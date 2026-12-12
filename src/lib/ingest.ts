import "server-only";
import { z } from "zod";
import { and, between, eq, inArray, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { Channel } from "@/db/schema";

/**
 * Bağlayıcı ajanının gönderdiği veriyi doğrular ve firmanın tablolarına yazar.
 * Her fonksiyon tenantId ile sınırlıdır; anahtarın ait olduğu firma dışına yazılamaz.
 */

const ymd = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tarih YYYY-AA-GG olmalı");
const code = z.string().trim().min(1).max(100);
const name = z.string().trim().min(1).max(300);
const amount = z.number().finite();
const channel = z.enum(["zincir", "yerel", "horeca"]);
const MAX_ROWS = 20000;

export const schemas = {
  products: z.object({ rows: z.array(z.object({ code, name, unitPrice: amount.optional(), unitCost: amount.optional() })).max(MAX_ROWS) }),
  customers: z.object({
    rows: z.array(z.object({
      code, name, channel: channel.optional(), creditLimit: amount.optional(),
      aging: z.object({ d0_30: amount, d31_60: amount, d61_90: amount, d90: amount }).optional(),
    })).max(MAX_ROWS),
  }),
  sales: z.object({
    from: ymd, to: ymd,
    rows: z.array(z.object({ date: ymd, customerCode: code.optional(), productCode: code.optional(), channel: channel.optional(), amount, cost: amount.optional() })).max(MAX_ROWS),
    // true ise [from, to] aralığındaki eski satışlar silinir. Büyük aralıklar parça parça gönderildiğinde yalnızca ilk parçada true olmalı.
    replace: z.boolean().default(true),
  }).refine((v) => v.from <= v.to, "from, to'dan büyük olamaz").refine((v) => v.rows.every((r) => r.date >= v.from && r.date <= v.to), "Satırlar from–to aralığında olmalı"),
  cash_accounts: z.object({ rows: z.array(z.object({ name, balance: amount })).max(500) }),
  purchases: z.object({
    from: ymd, to: ymd,
    rows: z.array(z.object({ date: ymd, supplier: name, productCode: code.optional(), qty: amount, amount })).max(MAX_ROWS),
    replace: z.boolean().default(true),
  }).refine((v) => v.from <= v.to, "from, to'dan büyük olamaz").refine((v) => v.rows.every((r) => r.date >= v.from && r.date <= v.to), "Satırlar from–to aralığında olmalı"),
};
export type Entity = keyof typeof schemas;
export const ENTITIES = Object.keys(schemas) as Entity[];

const chunk = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

export async function ingest(tid: string, entity: Entity, body: unknown): Promise<number> {
  switch (entity) {
    case "products": {
      const { rows } = schemas.products.parse(body);
      await db.transaction(async (tx) => {
        const names = await resolveNames(tx, s.products, tid, rows);
        for (const part of chunk(rows, 1000)) {
          await tx.insert(s.products).values(part.map((r) => ({ tenantId: tid, externalCode: r.code, name: names.get(r.code)!, unitPrice: r.unitPrice ?? 0, unitCost: r.unitCost ?? 0 })))
            .onConflictDoUpdate({
              target: [s.products.tenantId, s.products.externalCode],
              set: { unitPrice: sql`case when excluded.unit_price > 0 then excluded.unit_price else ${s.products.unitPrice} end`, unitCost: sql`case when excluded.unit_cost > 0 then excluded.unit_cost else ${s.products.unitCost} end` },
            });
        }
      });
      return rows.length;
    }
    case "customers": {
      const { rows } = schemas.customers.parse(body);
      await db.transaction(async (tx) => {
        const names = await resolveNames(tx, s.customers, tid, rows);
        for (const part of chunk(rows, 1000)) {
          await tx.insert(s.customers).values(part.map((r) => ({
            tenantId: tid, externalCode: r.code, name: names.get(r.code)!, channel: r.channel ?? "yerel",
            creditLimit: r.creditLimit ?? 0,
            due0to30: r.aging?.d0_30 ?? 0, due31to60: r.aging?.d31_60 ?? 0, due61to90: r.aging?.d61_90 ?? 0, due90plus: r.aging?.d90 ?? 0,
          }))).onConflictDoUpdate({
            target: [s.customers.tenantId, s.customers.externalCode],
            set: {
              channel: sql`excluded.channel`,
              // Limit ERP'den gelmiyorsa Pusula'da girilen değer korunur.
              creditLimit: sql`case when excluded.credit_limit > 0 then excluded.credit_limit else ${s.customers.creditLimit} end`,
              due0to30: sql`excluded.due_0_30`, due31to60: sql`excluded.due_31_60`, due61to90: sql`excluded.due_61_90`, due90plus: sql`excluded.due_90_plus`,
            },
          });
        }
      });
      return rows.length;
    }
    case "sales": {
      const v = schemas.sales.parse(body);
      await db.transaction(async (tx) => {
        const custCodes = [...new Set(v.rows.map((r) => r.customerCode).filter(Boolean))] as string[];
        const prodCodes = [...new Set(v.rows.map((r) => r.productCode).filter(Boolean))] as string[];
        const custs = new Map<string, { id: string; channel: Channel }>();
        for (const part of chunk(custCodes, 1000)) {
          const found = await tx.select({ id: s.customers.id, code: s.customers.externalCode, channel: s.customers.channel }).from(s.customers).where(and(eq(s.customers.tenantId, tid), inArray(s.customers.externalCode, part)));
          for (const c of found) custs.set(c.code!, { id: c.id, channel: c.channel });
        }
        const prods = new Map<string, string>();
        for (const part of chunk(prodCodes, 1000)) {
          const found = await tx.select({ id: s.products.id, code: s.products.externalCode }).from(s.products).where(and(eq(s.products.tenantId, tid), inArray(s.products.externalCode, part)));
          for (const p of found) prods.set(p.code!, p.id);
        }
        if (v.replace) await tx.delete(s.sales).where(and(eq(s.sales.tenantId, tid), between(s.sales.date, v.from, v.to)));
        const values = v.rows.map((r) => {
          const c = r.customerCode ? custs.get(r.customerCode) : undefined;
          return {
            tenantId: tid, date: r.date, amount: r.amount, cost: r.cost ?? null,
            channel: r.channel ?? c?.channel ?? ("yerel" as Channel),
            customerId: c?.id ?? null, productId: r.productCode ? prods.get(r.productCode) ?? null : null,
          };
        });
        for (const part of chunk(values, 2000)) await tx.insert(s.sales).values(part);
      });
      return v.rows.length;
    }
    case "purchases": {
      const v = schemas.purchases.parse(body);
      await db.transaction(async (tx) => {
        const codes = [...new Set(v.rows.map((r) => r.productCode).filter(Boolean))] as string[];
        const prods = new Map<string, string>();
        for (const part of chunk(codes, 1000)) {
          const found = await tx.select({ id: s.products.id, code: s.products.externalCode }).from(s.products).where(and(eq(s.products.tenantId, tid), inArray(s.products.externalCode, part)));
          for (const p of found) prods.set(p.code!, p.id);
        }
        if (v.replace) await tx.delete(s.purchases).where(and(eq(s.purchases.tenantId, tid), between(s.purchases.date, v.from, v.to)));
        const values = v.rows.map((r) => ({ tenantId: tid, date: r.date, supplier: r.supplier, qty: r.qty, amount: r.amount, productId: r.productCode ? prods.get(r.productCode) ?? null : null }));
        for (const part of chunk(values, 2000)) await tx.insert(s.purchases).values(part);
      });
      return v.rows.length;
    }
    case "cash_accounts": {
      const { rows } = schemas.cash_accounts.parse(body);
      await db.transaction(async (tx) => {
        await tx.delete(s.cashAccounts).where(eq(s.cashAccounts.tenantId, tid));
        if (rows.length) await tx.insert(s.cashAccounts).values(rows.map((r) => ({ tenantId: tid, name: r.name, balance: r.balance })));
      });
      return rows.length;
    }
  }
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type CardTable = typeof s.products | typeof s.customers;

/**
 * ERP kartlarının Pusula'daki adlarını belirler. Ad firma içinde benzersiz olmalı:
 * - aynı kodlu kart varsa mevcut adı korunur,
 * - aynı adlı ama kodsuz kart varsa (dosyadan gelmiş) koda bağlanır,
 * - ad başka bir koda aitse sonuna kod eklenir.
 */
async function resolveNames(tx: Tx, table: CardTable, tid: string, rows: { code: string; name: string }[]) {
  const existing = await tx.select({ id: table.id, name: table.name, code: table.externalCode }).from(table).where(eq(table.tenantId, tid));
  const byCode = new Map(existing.filter((e) => e.code).map((e) => [e.code!, e.name]));
  const byName = new Map(existing.map((e) => [e.name, e]));
  const used = new Set(existing.map((e) => e.name));
  const out = new Map<string, string>();
  for (const r of rows) {
    if (out.has(r.code)) continue;
    const known = byCode.get(r.code);
    if (known) { out.set(r.code, known); continue; }
    const n = r.name.slice(0, 250), same = byName.get(n);
    if (same && !same.code) {
      await tx.update(table).set({ externalCode: r.code }).where(eq(table.id, same.id));
      same.code = r.code;
      out.set(r.code, n);
      continue;
    }
    const finalName = used.has(n) ? `${n} (${r.code})` : n;
    used.add(finalName);
    out.set(r.code, finalName);
  }
  return out;
}
