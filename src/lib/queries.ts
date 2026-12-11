import "server-only";
import { and, asc, between, desc, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { Channel } from "@/db/schema";
import { addDays, type Ymd } from "./dates";

// Bu dosyadaki her sorgu ilk argüman olarak tenantId alır ve onunla filtreler.

export async function dailyTotals(tid: string, from: Ymd, to: Ymd) {
  const rows = await db
    .select({ date: s.sales.date, total: sql<string>`sum(${s.sales.amount})` })
    .from(s.sales)
    .where(and(eq(s.sales.tenantId, tid), between(s.sales.date, from, to)))
    .groupBy(s.sales.date);
  return new Map(rows.map((r) => [r.date, Number(r.total)]));
}

export async function salesSummary(tid: string, from: Ymd, to: Ymd) {
  const rows = await db
    .select({
      channel: s.sales.channel,
      amount: sql<string>`sum(${s.sales.amount})`,
      cost: sql<string>`sum(coalesce(${s.sales.cost}, 0))`,
      costed: sql<string>`sum(case when ${s.sales.cost} is null then 0 else ${s.sales.amount} end)`,
    })
    .from(s.sales)
    .where(and(eq(s.sales.tenantId, tid), between(s.sales.date, from, to)))
    .groupBy(s.sales.channel);
  const by = new Map<Channel, { amount: number; cost: number; costed: number }>();
  for (const r of rows) by.set(r.channel, { amount: Number(r.amount), cost: Number(r.cost), costed: Number(r.costed) });
  const total = [...by.values()].reduce((a, b) => a + b.amount, 0);
  const costed = [...by.values()].reduce((a, b) => a + b.costed, 0);
  const cost = [...by.values()].reduce((a, b) => a + b.cost, 0);
  // Marj yalnızca maliyeti bilinen satırlardan hesaplanır.
  const margin = costed > 0 ? (costed - cost) / costed : null;
  return { by, total, margin };
}

export async function productTotals(tid: string, from: Ymd, to: Ymd) {
  const prevFrom = addDays(from, -(Math.round((Date.parse(to) - Date.parse(from)) / 864e5) + 1));
  const prevTo = addDays(from, -1);
  const rows = await db
    .select({
      name: s.products.name,
      cur: sql<string>`sum(case when ${s.sales.date} between ${from} and ${to} then ${s.sales.amount} else 0 end)`,
      curCost: sql<string>`sum(case when ${s.sales.date} between ${from} and ${to} then coalesce(${s.sales.cost},0) else 0 end)`,
      prev: sql<string>`sum(case when ${s.sales.date} between ${prevFrom} and ${prevTo} then ${s.sales.amount} else 0 end)`,
    })
    .from(s.sales)
    .innerJoin(s.products, eq(s.sales.productId, s.products.id))
    .where(and(eq(s.sales.tenantId, tid), between(s.sales.date, prevFrom, to)))
    .groupBy(s.products.name);
  return rows
    .map((r) => {
      const cur = Number(r.cur), prev = Number(r.prev), cost = Number(r.curCost);
      return { name: r.name, revenue: cur, change: prev > 0 ? cur / prev - 1 : 0, margin: cur > 0 ? (cur - cost) / cur : 0 };
    })
    .sort((a, b) => b.revenue - a.revenue);
}

export async function customerTotals(tid: string, from: Ymd, to: Ymd) {
  const rows = await db
    .select({ id: s.sales.customerId, amount: sql<string>`sum(${s.sales.amount})` })
    .from(s.sales)
    .where(and(eq(s.sales.tenantId, tid), between(s.sales.date, from, to)))
    .groupBy(s.sales.customerId);
  return new Map(rows.filter((r) => r.id).map((r) => [r.id as string, Number(r.amount)]));
}

export const customers = (tid: string) =>
  db.select().from(s.customers).where(eq(s.customers.tenantId, tid)).orderBy(asc(s.customers.name));

export const cashAccounts = (tid: string) =>
  db.select().from(s.cashAccounts).where(eq(s.cashAccounts.tenantId, tid)).orderBy(desc(s.cashAccounts.balance));

export const cashItems = (tid: string, from: Ymd, to: Ymd) =>
  db.select().from(s.cashItems).where(and(eq(s.cashItems.tenantId, tid), between(s.cashItems.dueDate, from, to))).orderBy(asc(s.cashItems.dueDate));

export const creditLines = (tid: string) =>
  db.select().from(s.creditLines).where(eq(s.creditLines.tenantId, tid)).orderBy(asc(s.creditLines.name));

export const stockLots = (tid: string) =>
  db
    .select({ id: s.stockLots.id, lot: s.stockLots.lot, expiry: s.stockLots.expiryDate, qty: s.stockLots.qty, value: s.stockLots.value, product: s.products.name })
    .from(s.stockLots)
    .innerJoin(s.products, eq(s.stockLots.productId, s.products.id))
    .where(eq(s.stockLots.tenantId, tid))
    .orderBy(asc(s.stockLots.expiryDate));

export async function monthTarget(tid: string, month: string) {
  const r = await db.query.targets.findFirst({ where: and(eq(s.targets.tenantId, tid), eq(s.targets.month, month)) });
  return r?.amount;
}

export const importHistory = (tid: string) =>
  db
    .select({ id: s.imports.id, fileName: s.imports.fileName, rows: s.imports.rows, days: s.imports.days, createdAt: s.imports.createdAt, user: s.users.name })
    .from(s.imports)
    .leftJoin(s.users, eq(s.imports.userId, s.users.id))
    .where(eq(s.imports.tenantId, tid))
    .orderBy(desc(s.imports.createdAt))
    .limit(10);

export const members = (tid: string) =>
  db
    .select({ name: s.users.name, email: s.users.email, role: s.memberships.role })
    .from(s.memberships)
    .innerJoin(s.users, eq(s.memberships.userId, s.users.id))
    .where(eq(s.memberships.tenantId, tid))
    .orderBy(asc(s.users.name));
