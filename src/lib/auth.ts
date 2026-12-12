import "server-only";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Role } from "@/db/schema";
import { accessOf, type Access } from "./billing";
import { SESSION_COOKIE, SESSION_DAYS, signSession, verifySession } from "./session";

export type Ctx = {
  user: { id: string; name: string; email: string };
  tenant: { id: string; name: string; city: string | null; erp: string | null; plan: string; sector: string; demoData: boolean; billingStatus: string; trialEndsAt: Date; paidUntil: Date | null; iyzicoSubscriptionRef: string | null };
  access: Access;
  /** İstek mağaza uygulamasının içinden mi geliyor (ödeme bağlantıları gösterilmez) */
  app: boolean;
  role: Role;
  tenants: { id: string; name: string }[];
};

export async function setSession(uid: string, tid: string) {
  const jar = await cookies();
  jar.set(SESSION_COOKIE, await signSession({ uid, tid }), {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production",
    path: "/", maxAge: SESSION_DAYS * 86400,
  });
}

export async function clearSession() {
  (await cookies()).delete(SESSION_COOKIE);
}

/**
 * Her istekte oturumu ve firma üyeliğini veritabanından doğrular.
 * Tüm panel sorguları buradan dönen tenant.id ile sınırlandırılmalıdır.
 */
/** Mobil uygulama kabuğu Kullanıcı Ajanı'na bu işareti ekler (capacitor.config.ts appendUserAgent). */
export const APP_UA_MARK = "PusulaApp";

export async function isApp() {
  return ((await headers()).get("user-agent") ?? "").includes(APP_UA_MARK);
}

/**
 * allowLocked: aboneliği bitmiş firmada da çalışır (abonelik sayfası, çıkış, firma değiştirme).
 * Aksi halde erişimi kapalı firmada abonelik sayfasına yönlendirir.
 */
export async function requireCtx(opts: { allowLocked?: boolean } = {}): Promise<Ctx> {
  const s = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!s) redirect("/giris");
  const user = await db.query.users.findFirst({ where: eq(schema.users.id, s.uid) });
  if (!user) redirect("/giris");
  const rows = await db
    .select({ id: schema.tenants.id, name: schema.tenants.name, city: schema.tenants.city, erp: schema.tenants.erp, plan: schema.tenants.plan, sector: schema.tenants.sector, demoData: schema.tenants.demoData, billingStatus: schema.tenants.billingStatus, trialEndsAt: schema.tenants.trialEndsAt, paidUntil: schema.tenants.paidUntil, iyzicoSubscriptionRef: schema.tenants.iyzicoSubscriptionRef, role: schema.memberships.role })
    .from(schema.memberships)
    .innerJoin(schema.tenants, eq(schema.memberships.tenantId, schema.tenants.id))
    .where(eq(schema.memberships.userId, user.id))
    .orderBy(schema.tenants.name);
  if (!rows.length) redirect("/giris?hata=uyelik");
  const cur = rows.find((r) => r.id === s.tid) ?? rows[0];
  const access = accessOf(cur);
  if (!access.ok && !opts.allowLocked) redirect("/panel/abonelik");
  return {
    user: { id: user.id, name: user.name, email: user.email },
    tenant: { id: cur.id, name: cur.name, city: cur.city, erp: cur.erp, plan: cur.plan, sector: cur.sector, demoData: cur.demoData, billingStatus: cur.billingStatus, trialEndsAt: cur.trialEndsAt, paidUntil: cur.paidUntil, iyzicoSubscriptionRef: cur.iyzicoSubscriptionRef },
    access,
    app: await isApp(),
    role: cur.role,
    tenants: rows.map((r) => ({ id: r.id, name: r.name })),
  };
}

export async function isMember(userId: string, tenantId: string) {
  const m = await db.query.memberships.findFirst({
    where: and(eq(schema.memberships.userId, userId), eq(schema.memberships.tenantId, tenantId)),
  });
  return !!m;
}

export const canImport = (r: Role) => r === "owner" || r === "manager";
/** Rakip fiyatı girişi: izleyici dışındaki herkes. */
export const canEnterPrices = (r: Role) => r !== "viewer";
