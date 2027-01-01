"use server";
import bcrypt from "bcryptjs";
import { and, eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema as s } from "@/db";
import { clearSession } from "@/lib/auth";
import { userForReset } from "@/lib/reset";

export type ResetState = { error?: string };
const INVALID = "Bağlantı geçersiz, süresi dolmuş veya daha önce kullanılmış.";

export async function resetPassword(_: ResetState, form: FormData): Promise<ResetState> {
  const user = await userForReset(String(form.get("token") ?? ""));
  if (!user) return { error: INVALID };
  const password = String(form.get("password") ?? "");
  if (password.length < 8 || password.length > 200) return { error: "Şifre en az 8, en çok 200 karakter olmalı." };
  if (password !== String(form.get("password2") ?? "")) return { error: "Şifreler aynı değil." };
  // Eski özet koşulu: aynı bağlantı iki kez kullanılamaz.
  const done = await db.update(s.users).set({ passwordHash: await bcrypt.hash(password, 10) })
    .where(and(eq(s.users.id, user.id), eq(s.users.passwordHash, user.passwordHash))).returning({ id: s.users.id });
  if (!done.length) return { error: INVALID };
  await clearSession();
  redirect("/giris?sifre=ok");
}
