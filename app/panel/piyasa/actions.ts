"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import Papa from "papaparse";
import ExcelJS from "exceljs";
import { db, schema as s } from "@/db";
import { canEnterPrices, canImport, requireCtx } from "@/lib/auth";
import { todayTR } from "@/lib/dates";
import { parseAmount } from "@/lib/import";
import { rowsToCompetitorPrices } from "@/lib/market";

export type PriceState = { ok?: string; error?: string; errors?: { line: number; reason: string }[]; keep?: Record<string, string> };

const One = z.object({
  productId: z.string().uuid("Ürün seçin"),
  competitor: z.string().trim().min(1, "Rakip adını yazın").max(120),
  store: z.string().trim().max(120).optional(),
  observedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tarih seçin"),
});

export async function addPrice(_: PriceState, form: FormData): Promise<PriceState> {
  const ctx = await requireCtx();
  if (!canEnterPrices(ctx.role)) return { error: "Fiyat girme yetkiniz yok." };
  const raw = Object.fromEntries(form) as Record<string, string>;
  const keep = { productId: raw.productId ?? "", competitor: raw.competitor ?? "", store: raw.store ?? "", observedOn: raw.observedOn ?? "" };
  const p = One.safeParse(raw);
  if (!p.success) return { error: p.error.issues[0].message, keep: { ...keep, price: raw.price ?? "" } };
  const price = parseAmount(raw.price);
  if (price === null || price <= 0) return { error: "Fiyatı yazın (ör. 529,90)", keep: { ...keep, price: raw.price ?? "" } };
  if (p.data.observedOn > todayTR()) return { error: "İleri tarihli fiyat girilemez", keep: { ...keep, price: raw.price ?? "" } };
  const prod = await db.query.products.findFirst({ where: and(eq(s.products.id, p.data.productId), eq(s.products.tenantId, ctx.tenant.id)) });
  if (!prod) return { error: "Ürün bulunamadı", keep };
  await db.insert(s.competitorPrices).values({ tenantId: ctx.tenant.id, productId: prod.id, competitor: p.data.competitor, store: p.data.store || null, price, observedOn: p.data.observedOn, enteredBy: ctx.user.id });
  revalidatePath("/panel/piyasa");
  // Aynı rakip ve marketten art arda giriş kolay olsun diye ürün ve fiyat dışındakiler korunur.
  return { ok: `${prod.name}: ${p.data.competitor} fiyatı kaydedildi.`, keep: { competitor: keep.competitor, store: keep.store, observedOn: keep.observedOn } };
}

export async function deletePrice(form: FormData) {
  const ctx = await requireCtx();
  const id = Number(form.get("id"));
  if (!Number.isFinite(id)) return;
  const where = canImport(ctx.role)
    ? and(eq(s.competitorPrices.id, id), eq(s.competitorPrices.tenantId, ctx.tenant.id))
    : and(eq(s.competitorPrices.id, id), eq(s.competitorPrices.tenantId, ctx.tenant.id), eq(s.competitorPrices.enteredBy, ctx.user.id));
  await db.delete(s.competitorPrices).where(where);
  revalidatePath("/panel/piyasa");
}

export async function importPrices(_: PriceState, form: FormData): Promise<PriceState> {
  const ctx = await requireCtx();
  if (!canEnterPrices(ctx.role)) return { error: "Fiyat girme yetkiniz yok." };
  const file = form.get("file");
  if (!(file instanceof File) || !file.size) return { error: "Bir dosya seçin." };
  if (file.size > 5 * 1024 * 1024) return { error: "Dosya 5 MB'tan büyük olamaz." };
  let table: unknown[][] = [];
  if (file.name.toLowerCase().endsWith(".xlsx")) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Buffer.from(await file.arrayBuffer()) as never);
    wb.worksheets[0]?.eachRow({ includeEmpty: false }, (row) => {
      table.push((row.values as unknown[]).slice(1).map((v) => (v && typeof v === "object" && !(v instanceof Date) ? ((v as { result?: unknown; text?: unknown }).result ?? (v as { text?: unknown }).text ?? "") : v)));
    });
  } else {
    table = Papa.parse<string[]>((await file.text()).replace(/^﻿/, ""), { skipEmptyLines: true, delimitersToGuess: [";", "\t", ",", "|"] }).data;
  }
  const products = await db.select({ id: s.products.id, name: s.products.name, code: s.products.externalCode }).from(s.products).where(eq(s.products.tenantId, ctx.tenant.id));
  const { rows, errors } = rowsToCompetitorPrices(table, products, todayTR());
  if (!rows.length) return { error: "Hiç satır işlenemedi.", errors: errors.slice(0, 20) };
  for (let i = 0; i < rows.length; i += 2000) {
    await db.insert(s.competitorPrices).values(rows.slice(i, i + 2000).map((r) => ({ ...r, store: r.store ?? null, tenantId: ctx.tenant.id, enteredBy: ctx.user.id })));
  }
  revalidatePath("/panel/piyasa");
  return { ok: `${rows.length} fiyat yüklendi.${errors.length ? ` ${errors.length} satır atlandı.` : ""}`, errors: errors.slice(0, 20) };
}
