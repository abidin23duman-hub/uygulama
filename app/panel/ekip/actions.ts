"use server";
import { randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { canImport, requireCtx } from "@/lib/auth";
import { hashKey } from "@/lib/apikey";
import { publicUrl } from "@/lib/public-url";
import { resetLink } from "@/lib/reset";

export type InviteState = { error?: string; link?: string; email?: string; role?: string };
const INVITE_DAYS = 7;

const Invite = z.object({
  email: z.string().trim().toLowerCase().email("Geçerli bir e-posta girin"),
  role: z.enum(["owner", "manager", "viewer", "field"]),
});

export async function createInvite(_: InviteState, form: FormData): Promise<InviteState> {
  const ctx = await requireCtx();
  if (!canImport(ctx.role)) return { error: "Davet göndermek için yönetici yetkisi gerekir." };
  const keep = { email: String(form.get("email") ?? ""), role: String(form.get("role") ?? "viewer") };
  const p = Invite.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0].message, ...keep };
  const { email, role } = p.data;
  if (role === "owner" && ctx.role !== "owner") return { error: "Sahip rolünü yalnızca firma sahibi verebilir.", ...keep };
  const existing = await db
    .select({ id: s.users.id })
    .from(s.memberships)
    .innerJoin(s.users, eq(s.memberships.userId, s.users.id))
    .where(and(eq(s.memberships.tenantId, ctx.tenant.id), eq(s.users.email, email)));
  if (existing.length) return { error: "Bu kişi zaten firmanın kullanıcısı.", ...keep };
  const token = randomBytes(24).toString("base64url");
  // Aynı e-postaya bekleyen eski davetler geçersiz olur.
  await db.delete(s.invites).where(and(eq(s.invites.tenantId, ctx.tenant.id), eq(s.invites.email, email), isNull(s.invites.acceptedAt)));
  await db.insert(s.invites).values({
    tenantId: ctx.tenant.id, email, role, tokenHash: hashKey(token), invitedBy: ctx.user.id,
    expiresAt: new Date(Date.now() + INVITE_DAYS * 864e5),
  });
  const h = await headers();
  const base = publicUrl() ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  revalidatePath("/panel/ekip");
  return { link: `${base}/davet/${token}`, email };
}

export async function revokeInvite(form: FormData) {
  const ctx = await requireCtx();
  if (!canImport(ctx.role)) return;
  await db.delete(s.invites).where(and(eq(s.invites.id, String(form.get("id"))), eq(s.invites.tenantId, ctx.tenant.id)));
  revalidatePath("/panel/ekip");
}

export async function changeRole(form: FormData) {
  const ctx = await requireCtx();
  const userId = String(form.get("userId")), role = z.enum(["owner", "manager", "viewer", "field"]).safeParse(form.get("role"));
  if (ctx.role !== "owner" || userId === ctx.user.id || !role.success) return;
  await db.update(s.memberships).set({ role: role.data }).where(and(eq(s.memberships.tenantId, ctx.tenant.id), eq(s.memberships.userId, userId)));
  revalidatePath("/panel/ekip");
}

export async function removeMember(form: FormData) {
  const ctx = await requireCtx();
  const userId = String(form.get("userId"));
  if (ctx.role !== "owner" || userId === ctx.user.id) return;
  await db.delete(s.memberships).where(and(eq(s.memberships.tenantId, ctx.tenant.id), eq(s.memberships.userId, userId)));
  revalidatePath("/panel/ekip");
}

export async function pendingInvites(tid: string) {
  return db.select().from(s.invites).where(and(eq(s.invites.tenantId, tid), isNull(s.invites.acceptedAt), gt(s.invites.expiresAt, new Date()))).orderBy(s.invites.createdAt);
}

export type ResetLinkState = { error?: string; link?: string };

/** Firma sahibi, yalnızca kendi firmalarında kayıtlı ve sahip olmayan kullanıcılara bağlantı üretebilir. */
export async function createResetLink(_: ResetLinkState, form: FormData): Promise<ResetLinkState> {
  const ctx = await requireCtx();
  if (ctx.role !== "owner") return { error: "Bunu yalnızca firma sahibi yapabilir." };
  const userId = String(form.get("userId"));
  const theirs = await db.select({ tid: s.memberships.tenantId, role: s.memberships.role }).from(s.memberships).where(eq(s.memberships.userId, userId));
  const mine = new Set((await db.select({ tid: s.memberships.tenantId }).from(s.memberships)
    .where(and(eq(s.memberships.userId, ctx.user.id), eq(s.memberships.role, "owner")))).map((m) => m.tid));
  const allowed = userId !== ctx.user.id && theirs.some((m) => m.tid === ctx.tenant.id) && theirs.every((m) => m.role !== "owner" && mine.has(m.tid));
  if (!allowed) return { error: "Bu kullanıcı için destek ekibine başvurun." };
  return { link: (await resetLink(userId)) ?? undefined };
}
