import "server-only";
import { headers } from "next/headers";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { passwordMark, signReset, verifyReset } from "./session";
import { publicUrl } from "./public-url";

export async function resetLink(userId: string) {
  const user = await db.query.users.findFirst({ where: eq(s.users.id, userId) });
  if (!user) return null;
  const h = await headers();
  const base = publicUrl() ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  return `${base}/sifre/${await signReset(user.id, user.passwordHash)}`;
}

/** Bağlantı geçerliyse kullanıcıyı döner; süresi dolmuş veya kullanılmışsa null. */
export async function userForReset(token: string) {
  const p = await verifyReset(token);
  if (!p) return null;
  const user = await db.query.users.findFirst({ where: eq(s.users.id, p.uid) });
  return user && passwordMark(user.passwordHash) === p.pm ? user : null;
}
