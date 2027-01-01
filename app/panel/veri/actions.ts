"use server";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema as s } from "@/db";
import { canImport, requireCtx } from "@/lib/auth";
import { rowsToSales } from "@/lib/import";
import { rowsToReceivables, rowsToStock } from "@/lib/import-snapshot";
import { todayTR } from "@/lib/dates";
import { MAX_BYTES, readTable } from "@/lib/read-table";
import { sectorChannel, sectorOf } from "@/lib/sectors";

export type ImportState = { ok?: string; error?: string; errors?: { line: number; reason: string }[] };

export async function importSales(_: ImportState, form: FormData): Promise<ImportState> {
  const ctx = await requireCtx();
  if (!canImport(ctx.role)) return { error: "Veri yükleme yetkiniz yok. Firma yöneticinizle görüşün." };
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Bir dosya seçin." };
  if (file.size > MAX_BYTES) return { error: "Dosya 10 MB'tan büyük olamaz." };

  let table: unknown[][];
  try { table = await readTable(file); } catch (e) { return { error: e instanceof Error ? e.message : "Dosya okunamadı." }; }
  const { rows, errors } = rowsToSales(table, (v) => sectorChannel(sectorOf(ctx.tenant.sector), v));
  if (!rows.length) return { error: "Hiç satır işlenemedi. Sütun başlıklarını şablonla karşılaştırın.", errors: errors.slice(0, 20) };

  const tid = ctx.tenant.id;
  const dates = [...new Set(rows.map((r) => r.date))];
  await db.transaction(async (tx) => {
    // Müşteri ve ürün adlarını eşleştir; yoksa oluştur.
    const custNames = [...new Set(rows.map((r) => r.customer).filter(Boolean))] as string[];
    const prodNames = [...new Set(rows.map((r) => r.product).filter(Boolean))] as string[];
    if (custNames.length) {
      const firstChannel = new Map(rows.filter((r) => r.customer).map((r) => [r.customer!, r.channel]));
      await tx.insert(s.customers).values(custNames.map((n) => ({ tenantId: tid, name: n, channel: firstChannel.get(n)! }))).onConflictDoNothing();
    }
    if (prodNames.length) {
      await tx.insert(s.products).values(prodNames.map((n) => ({ tenantId: tid, name: n, unitPrice: 0, unitCost: 0 }))).onConflictDoNothing();
    }
    const cmap = new Map(custNames.length ? (await tx.select({ id: s.customers.id, name: s.customers.name }).from(s.customers).where(and(eq(s.customers.tenantId, tid), inArray(s.customers.name, custNames)))).map((c) => [c.name, c.id]) : []);
    const pmap = new Map(prodNames.length ? (await tx.select({ id: s.products.id, name: s.products.name }).from(s.products).where(and(eq(s.products.tenantId, tid), inArray(s.products.name, prodNames)))).map((p) => [p.name, p.id]) : []);

    // Dosyadaki günlerin eski kayıtları silinip yenileri yazılır (aynı dosya iki kez yüklenirse çift sayılmaz).
    for (let i = 0; i < dates.length; i += 500) {
      await tx.delete(s.sales).where(and(eq(s.sales.tenantId, tid), inArray(s.sales.date, dates.slice(i, i + 500))));
    }
    const values = rows.map((r) => ({
      tenantId: tid, date: r.date, channel: r.channel, amount: r.amount, cost: r.cost ?? null,
      customerId: r.customer ? cmap.get(r.customer) ?? null : null,
      productId: r.product ? pmap.get(r.product) ?? null : null,
    }));
    for (let i = 0; i < values.length; i += 1000) await tx.insert(s.sales).values(values.slice(i, i + 1000));
    await tx.insert(s.imports).values({ tenantId: tid, userId: ctx.user.id, fileName: file.name.slice(0, 200), rows: rows.length, days: dates.length });
  });
  revalidatePath("/panel", "layout");
  return {
    ok: `${rows.length} satır yüklendi, ${dates.length} gün güncellendi.${errors.length ? ` ${errors.length} satır atlandı.` : ""}`,
    errors: errors.slice(0, 20),
  };
}

/** Alacak yaşlandırma veya stok partisi dosyası: firmanın önceki durumu bu dosyayla tamamen değiştirilir. */
export async function importSnapshot(_: ImportState, form: FormData): Promise<ImportState> {
  const ctx = await requireCtx();
  if (!canImport(ctx.role)) return { error: "Veri yükleme yetkiniz yok. Firma yöneticinizle görüşün." };
  const kind = form.get("kind") === "stok" ? "stok" : "alacak";
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Bir dosya seçin." };
  if (file.size > MAX_BYTES) return { error: "Dosya 10 MB'tan büyük olamaz." };
  let table: unknown[][];
  try { table = await readTable(file); } catch (e) { return { error: e instanceof Error ? e.message : "Dosya okunamadı." }; }

  const tid = ctx.tenant.id;
  const log = (tx: Parameters<Parameters<typeof db.transaction>[0]>[0], label: string, rows: number) =>
    tx.insert(s.imports).values({ tenantId: tid, userId: ctx.user.id, fileName: `${label}: ${file.name}`.slice(0, 200), rows, days: 0 });
  const demoNote = ctx.tenant.demoData ? " Dikkat: örnek veriler hâlâ açık. Onları sonradan silerseniz bu yüklediğiniz de silinir; önce Ayarlar'dan örnek verileri silip dosyayı yeniden yükleyin." : "";
  const rejected = (errors: ImportState["errors"]) => ({ error: "Dosya yüklenmedi, eski veriler duruyor. Hataları düzeltip yeniden deneyin.", errors: errors!.slice(0, 20) });

  if (kind === "alacak") {
    const { rows, errors } = rowsToReceivables(table, todayTR(), (v) => sectorChannel(sectorOf(ctx.tenant.sector), v));
    if (errors.length || !rows.length) return rejected(errors);
    await db.transaction(async (tx) => {
      await tx.update(s.customers).set({ due0to30: 0, due31to60: 0, due61to90: 0, due90plus: 0 }).where(eq(s.customers.tenantId, tid));
      for (const r of rows) {
        const due = { due0to30: r.d0_30, due31to60: r.d31_60, due61to90: r.d61_90, due90plus: r.d90 };
        await tx.insert(s.customers).values({ tenantId: tid, name: r.customer, channel: r.channel ?? "yerel", ...due })
          .onConflictDoUpdate({ target: [s.customers.tenantId, s.customers.name], set: { ...due, ...(r.channel ? { channel: r.channel } : {}) } });
      }
      await log(tx, "Alacak", rows.length);
    });
    revalidatePath("/panel", "layout");
    return { ok: `${rows.length} müşterinin alacağı yüklendi. Dosyada olmayan müşterilerin alacağı sıfırlandı.${demoNote}` };
  }

  const { rows, errors } = rowsToStock(table);
  if (errors.length || !rows.length) return rejected(errors);
  await db.transaction(async (tx) => {
    const byName = new Map(rows.map((r) => [r.product, r]));
    const names = [...byName.keys()];
    for (let i = 0; i < names.length; i += 500) {
      await tx.insert(s.products).values(names.slice(i, i + 500).map((name) => {
        const r = byName.get(name)!;
        return { tenantId: tid, name, unitPrice: 0, unitCost: r.qty > 0 ? r.value / r.qty : 0 };
      })).onConflictDoNothing();
    }
    const ids = new Map((await tx.select({ id: s.products.id, name: s.products.name }).from(s.products).where(eq(s.products.tenantId, tid))).map((p) => [p.name, p.id]));
    await tx.delete(s.stockLots).where(eq(s.stockLots.tenantId, tid));
    const values = rows.map((r) => ({ tenantId: tid, productId: ids.get(r.product)!, lot: r.lot, expiryDate: r.expiry, qty: r.qty, value: r.value }));
    for (let i = 0; i < values.length; i += 1000) await tx.insert(s.stockLots).values(values.slice(i, i + 1000));
    await log(tx, "Stok", rows.length);
  });
  revalidatePath("/panel", "layout");
  return { ok: `${rows.length} stok satırı yüklendi. Önceki stok listesi bununla değiştirildi.${demoNote}` };
}
