"use server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { clearSession, isMember, requireCtx, setSession } from "@/lib/auth";

const DUMMY_HASH = bcrypt.hashSync("zamanlama-esitleme", 10);

export type LoginState = { error?: string; email?: string };

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "E-posta ve şifre gerekli.", email };
  const user = await db.query.users.findFirst({ where: eq(schema.users.email, email) });
  // Kullanıcı yoksa da karşılaştırma yaparak yanıt süresini eşitleriz.
  const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !ok) return { error: "E-posta veya şifre hatalı.", email };
  const m = await db.query.memberships.findFirst({ where: eq(schema.memberships.userId, user.id) });
  if (!m) return { error: "Bu hesaba bağlı bir firma yok. Kayıt sayfasından aynı e-posta ve şifreyle firmanızı oluşturabilirsiniz.", email };
  await setSession(user.id, m.tenantId);
  redirect("/panel");
}

export async function logout() {
  await clearSession();
  redirect("/giris");
}

export async function switchTenant(form: FormData) {
  const ctx = await requireCtx({ allowLocked: true });
  const tid = String(form.get("tenant") ?? "");
  if (await isMember(ctx.user.id, tid)) await setSession(ctx.user.id, tid);
  redirect(String(form.get("back") ?? "/panel").startsWith("/panel") ? String(form.get("back")) : "/panel");
}
