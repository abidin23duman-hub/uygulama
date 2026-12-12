import "server-only";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { addMonth } from "./billing";
import type { PlanId } from "./plans";

/** Ödeme başarılı: firmayı aktif yapar, bir aylık dönem açar. */
export async function activate(tid: string, plan: PlanId, refs: { subscription?: string | null; customer?: string | null } = {}, now = new Date()) {
  await db.update(s.tenants).set({
    billingStatus: "active", plan, paidUntil: addMonth(now),
    ...(refs.subscription !== undefined ? { iyzicoSubscriptionRef: refs.subscription } : {}),
    ...(refs.customer !== undefined ? { iyzicoCustomerRef: refs.customer } : {}),
  }).where(eq(s.tenants.id, tid));
}

/** Yenileme ödemesi alındı: dönemi bir ay uzatır (dönem sonundan ya da bugünden, hangisi ileriyse). */
export async function renew(tid: string, now = new Date()) {
  const t = await db.query.tenants.findFirst({ where: eq(s.tenants.id, tid) });
  if (!t) return;
  // İlk ödemenin bildirimi: dönem zaten açıldı (activate), yeniden uzatma
  if (t.paidUntil && t.paidUntil.getTime() - now.getTime() > 20 * 864e5) return;
  const from = t.paidUntil && t.paidUntil > now ? t.paidUntil : now;
  await db.update(s.tenants).set({ billingStatus: "active", paidUntil: addMonth(from) }).where(eq(s.tenants.id, tid));
}

export async function markPastDue(tid: string) {
  await db.update(s.tenants).set({ billingStatus: "past_due" }).where(eq(s.tenants.id, tid));
}

export async function markCanceled(tid: string) {
  await db.update(s.tenants).set({ billingStatus: "canceled" }).where(eq(s.tenants.id, tid));
}
