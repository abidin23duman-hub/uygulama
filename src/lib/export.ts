import "server-only";
import ExcelJS from "exceljs";
import { PassThrough, Readable } from "node:stream";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";

type Row = Record<string, unknown>;

const cell = (v: unknown) => (v == null ? null : v instanceof Date ? v.toISOString() : typeof v === "object" ? JSON.stringify(v) : v);

/**
 * Firmanın tüm verisini Excel olarak akıtır (kullanım koşulları 10.3).
 * Şifre özetleri, API anahtarı ve davet belirteci özetleri dışarı verilmez.
 */
export async function exportTenant(tenantId: string): Promise<ReadableStream<Uint8Array>> {
  const [firm, members, customers, products] = await Promise.all([
    db.select({ ad: s.tenants.name, sehir: s.tenants.city, sektor: s.tenants.sector, plan: s.tenants.plan, erp: s.tenants.erp, fatura_bilgileri: s.tenants.billingInfo, olusturma: s.tenants.createdAt }).from(s.tenants).where(eq(s.tenants.id, tenantId)),
    db.select({ ad: s.users.name, eposta: s.users.email, rol: s.memberships.role }).from(s.memberships).innerJoin(s.users, eq(s.memberships.userId, s.users.id)).where(eq(s.memberships.tenantId, tenantId)),
    db.select().from(s.customers).where(eq(s.customers.tenantId, tenantId)),
    db.select().from(s.products).where(eq(s.products.tenantId, tenantId)),
  ]);
  const customerName = new Map(customers.map((c) => [c.id, c.name]));
  const productName = new Map(products.map((p) => [p.id, p.name]));

  const sheets: [string, () => PromiseLike<Row[]>][] = [
    ["Firma", async () => firm],
    ["Kullanıcılar", async () => members],
    ["Müşteriler", async () => customers],
    ["Ürünler", async () => products],
    ["Satışlar", () => db.select().from(s.sales).where(eq(s.sales.tenantId, tenantId)).orderBy(s.sales.date)],
    ["Kasa ve banka", () => db.select().from(s.cashAccounts).where(eq(s.cashAccounts.tenantId, tenantId))],
    ["Planlı nakit", () => db.select().from(s.cashItems).where(eq(s.cashItems.tenantId, tenantId))],
    ["Kredi limitleri", () => db.select().from(s.creditLines).where(eq(s.creditLines.tenantId, tenantId))],
    ["Stok partileri", () => db.select().from(s.stockLots).where(eq(s.stockLots.tenantId, tenantId))],
    ["Hedefler", () => db.select().from(s.targets).where(eq(s.targets.tenantId, tenantId))],
    ["Alışlar", () => db.select().from(s.purchases).where(eq(s.purchases.tenantId, tenantId))],
    ["Rakip fiyatları", () => db.select().from(s.competitorPrices).where(eq(s.competitorPrices.tenantId, tenantId))],
    ["Belgeler", () => db.select().from(s.documents).where(eq(s.documents.tenantId, tenantId))],
    ["Yapay zekâ yorumları", () => db.select().from(s.aiInsights).where(eq(s.aiInsights.tenantId, tenantId))],
    ["Yüklemeler", () => db.select().from(s.imports).where(eq(s.imports.tenantId, tenantId))],
    ["ERP bağlantıları", () => db.select({ erp: s.connectors.erp, ad: s.connectors.name, son_esitleme: s.connectors.lastSyncAt, olusturma: s.connectors.createdAt }).from(s.connectors).where(eq(s.connectors.tenantId, tenantId))],
  ];

  const out = new PassThrough();
  const book = new ExcelJS.stream.xlsx.WorkbookWriter({ stream: out });
  const write = async () => {
    for (const [title, load] of sheets) {
      const rows = await load();
      const keys = rows.length ? Object.keys(rows[0]).filter((k) => k !== "tenantId") : [];
      const named = (r: Row) => [
        ...keys.map((k) => cell(r[k])),
        ...("customerId" in r ? [customerName.get(r.customerId as string) ?? null] : []),
        ...("productId" in r ? [productName.get(r.productId as string) ?? null] : []),
      ];
      const sheet = book.addWorksheet(title);
      if (!rows.length) sheet.addRow(["Kayıt yok"]).commit();
      else {
        sheet.addRow([...keys, ...("customerId" in rows[0] ? ["müşteri"] : []), ...("productId" in rows[0] ? ["ürün"] : [])]).commit();
        for (const r of rows) sheet.addRow(named(r)).commit();
      }
      sheet.commit();
    }
    await book.commit();
  };
  write().catch((e) => {
    console.error("[disa-aktar]", e);
    out.destroy(e);
  });
  return Readable.toWeb(out) as ReadableStream<Uint8Array>;
}
