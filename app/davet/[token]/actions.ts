"use server";
import bcrypt from "bcryptjs";
import { and, eq, gt, isNull } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema as s } from "@/db";
import { setSession } from "@/lib/auth";
import { hashKey } from "@/lib/apikey";

export type AcceptState = { error?: string; name?: string };

export async function findInvite(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const rows = await db
    .select({ id: s.invites.id, email: s.invites.email, role: s.invites.role, tenantId: s.invites.tenantId, tenant: s.tenants.name })
    .from(s.invites)
    .innerJoin(s.tenants, eq(s.invites.tenantId, s.tenants.id))
    .where(and(eq(s.invites.tokenHash, hashKey(token)), isNull(s.invites.acceptedAt), gt(s.invites.expiresAt, new Date())));
  return rows[0] ?? null;
}

export async function acceptInvite(_: AcceptState, form: FormData): Promise<AcceptState> {
  const token = String(form.get("token") ?? "");
  const inv = await findInvite(token);
  if (!inv) return { error: "Davet geçersiz veya süresi dolmuş." };
  const password = String(form.get("password") ?? "");
  const keep = { name: String(form.get("name") ?? "") };
  const user = await db.query.users.findFirst({ where: eq(s.users.email, inv.email) });
  let userId: string;
  if (user) {
    if (!(await bcrypt.compare(password, user.passwordHash))) return { error: "Şifre hatalı.", ...keep };
    userId = user.id;
  } else {
    const name = String(form.get("name") ?? "").trim();
    if (name.length < 2) return { error: "Adınızı girin.", ...keep };
    if (password.length < 8) return { error: "Şifre en az 8 karakter olmalı.", ...keep };
    if (password !== String(form.get("password2") ?? "")) return { error: "Şifreler aynı değil.", ...keep };
    const [u] = await db.insert(s.users).values({ email: inv.email, name: name.slice(0, 100), passwordHash: await bcrypt.hash(password, 10) }).returning({ id: s.users.id });
    userId = u.id;
  }
  const done = await db.transaction(async (tx) => {
    // Aynı anda iki kez kullanılmasını engellemek için yalnızca kabul edilmemiş davet güncellenir.
    const upd = await tx.update(s.invites).set({ acceptedAt: new Date() }).where(and(eq(s.invites.id, inv.id), isNull(s.invites.acceptedAt))).returning({ id: s.invites.id });
    if (!upd.length) return false;
    await tx.insert(s.memberships).values({ userId, tenantId: inv.tenantId, role: inv.role }).onConflictDoNothing();
    return true;
  });
  if (!done) return { error: "Bu davet zaten kullanıldı.", ...keep };
  await setSession(userId, inv.tenantId);
  redirect("/panel");
}
