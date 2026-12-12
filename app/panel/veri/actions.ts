"use server";
import ExcelJS from "exceljs";
import Papa from "papaparse";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema as s } from "@/db";
import { canImport, requireCtx } from "@/lib/auth";
import { rowsToSales } from "@/lib/import";
import { sectorChannel, sectorOf } from "@/lib/sectors";

export type ImportState = { ok?: string; error?: string; errors?: { line: number; reason: string }[] };

const MAX_BYTES = 10 * 1024 * 1024;

async function readTable(file: File): Promise<unknown[][]> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".xlsx")) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Buffer.from(await file.arrayBuffer()) as never);
    const ws = wb.worksheets[0];
    if (!ws) return [];
    const out: unknown[][] = [];
    ws.eachRow({ includeEmpty: false }, (row) => {
      const vals = (row.values as unknown[]).slice(1).map((v) => {
        if (v && typeof v === "object" && !(v instanceof Date)) {
          const o = v as { result?: unknown; text?: unknown; richText?: { text: string }[] };
          if (o.result !== undefined) return o.result;
          if (o.richText) return o.richText.map((t) => t.text).join("");
          if (o.text !== undefined) return o.text;
        }
        return v;
      });
      out.push(vals);
    });
    return out;
  }
  if (name.endsWith(".xls")) throw new Error("Eski .xls biçimi desteklenmiyor. Dosyayı Excel'de .xlsx veya .csv olarak kaydedin.");
  const text = (await file.text()).replace(/^﻿/, "");
  const parsed = Papa.parse<string[]>(text, { skipEmptyLines: true, delimitersToGuess: [";", "\t", ",", "|"] });
  return parsed.data;
}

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
