import "server-only";
import { and, between, eq, isNotNull, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { addDays, todayTR } from "./dates";
import { collectionRisk, orderForecast, stockForecast } from "./forecast";
import { sectorOf } from "./sectors";

/** Akıllı tahmin ekranının verisi: tüm sorgular firmaya sınırlıdır. */
export async function forecasts(t: { id: string; sector: string }) {
  const tid = t.id, sec = sectorOf(t.sector);
  const today = todayTR(), ref = addDays(today, -1);
  const [stock, prodDaily, custDaily, custs] = await Promise.all([
    db.select({ id: s.products.id, name: s.products.name, value: sql<string>`sum(${s.stockLots.value})` })
      .from(s.stockLots).innerJoin(s.products, eq(s.stockLots.productId, s.products.id))
      .where(and(eq(s.stockLots.tenantId, tid), sql`${s.stockLots.expiryDate} >= ${today}`))
      .groupBy(s.products.id, s.products.name),
    db.select({ id: s.sales.productId, date: s.sales.date, v: sql<string>`sum(coalesce(${s.sales.cost}, ${s.sales.amount}))` })
      .from(s.sales).where(and(eq(s.sales.tenantId, tid), isNotNull(s.sales.productId), between(s.sales.date, addDays(ref, -380), ref)))
      .groupBy(s.sales.productId, s.sales.date),
    db.select({ id: s.sales.customerId, date: s.sales.date, v: sql<string>`sum(${s.sales.amount})` })
      .from(s.sales).where(and(eq(s.sales.tenantId, tid), isNotNull(s.sales.customerId), between(s.sales.date, addDays(ref, -119), ref)))
      .groupBy(s.sales.customerId, s.sales.date),
    db.select().from(s.customers).where(eq(s.customers.tenantId, tid)),
  ]);
  const group = (rows: { id: string | null; date: string; v: string }[]) => {
    const m = new Map<string, Map<string, number>>();
    for (const r of rows) {
      if (!r.id) continue;
      if (!m.has(r.id)) m.set(r.id, new Map());
      m.get(r.id)!.set(r.date, Number(r.v));
    }
    return m;
  };
  const pd = group(prodDaily), cd = group(custDaily);
  const stockRows = stock.map((p) => stockForecast({ name: p.name, stock: Number(p.value), daily: pd.get(p.id) ?? new Map() }, ref))
    .sort((a, b) => (a.cover ?? 1e9) - (b.cover ?? 1e9));
  const orders = custs.map((c) => orderForecast({ name: c.name, days: cd.get(c.id) ?? new Map() }, ref));
  const trendOf = new Map(orders.map((o) => [o.name, o.trend]));
  const risks = sec.modules.alacak
    ? custs.map((c) => collectionRisk({ name: c.name, limit: c.creditLimit, d0: c.due0to30, d31: c.due31to60, d61: c.due61to90, d90: c.due90plus, trend: trendOf.get(c.name) ?? null }))
      .sort((a, b) => b.score - a.score)
    : [];
  return { ref, stock: stockRows, orders, risks, alacak: sec.modules.alacak, party: sec.party };
}

export type Forecasts = Awaited<ReturnType<typeof forecasts>>;
