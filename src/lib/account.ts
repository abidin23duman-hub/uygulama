import "server-only";
import { and, eq, ne, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { billingMode, cancelSubscription } from "./iyzico";

/**
 * Kullanıcının tek sahibi olduğu firmalar. Başka kullanıcısı olan firmalar hesap silinmeden önce
 * devredilmeli (Ekip'ten başka birine sahip rolü) veya silinmelidir; tek kullanıcılı firmalar hesapla birlikte silinir.
 */
export async function soleOwnedFirms(userId: string) {
  const owned = await db
    .select({ id: s.tenants.id, name: s.tenants.name })
    .from(s.memberships)
    .innerJoin(s.tenants, eq(s.memberships.tenantId, s.tenants.id))
    .where(and(eq(s.memberships.userId, userId), eq(s.memberships.role, "owner")));
  const out: { id: string; name: string; otherMembers: number }[] = [];
  for (const t of owned) {
    const [r] = await db
      .select({
        owners: sql<number>`count(*) filter (where ${s.memberships.role} = 'owner')::int`,
        members: sql<number>`count(*)::int`,
      })
      .from(s.memberships)
      .where(and(eq(s.memberships.tenantId, t.id), ne(s.memberships.userId, userId)));
    if (r.owners === 0) out.push({ ...t, otherMembers: r.members });
  }
  return out;
}

/** Firmayı ve tüm verisini siler; varsa iyzico aboneliğini iptal eder. Geri alınamaz. */
export async function deleteTenant(tid: string) {
  const t = await db.query.tenants.findFirst({ where: eq(s.tenants.id, tid) });
  if (!t) return;
  if (t.iyzicoSubscriptionRef && billingMode() === "iyzico" && t.billingStatus !== "canceled") {
    const r = await cancelSubscription(t.iyzicoSubscriptionRef).catch(() => null);
    if (r?.status !== "success") throw new Error("iyzico aboneliği iptal edilemedi; firma silinmedi. Lütfen tekrar deneyin.");
  }
  // Satış, stok, finans, bağlayıcı, davet ve üyelik kayıtları ON DELETE CASCADE ile birlikte silinir
  await db.delete(s.tenants).where(eq(s.tenants.id, tid));
}

/** Kullanıcıyı siler (üyelikleri silinir; girdiği kayıtlarda adı boşaltılır). */
export async function deleteUser(userId: string) {
  await db.delete(s.users).where(eq(s.users.id, userId));
}
