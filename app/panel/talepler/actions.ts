"use server";
import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { demoRequests, users } from "@/db/schema";
import { resetLink } from "@/lib/reset";
import { requireCtx } from "@/lib/auth";
import { isAdminEmail } from "@/lib/demo-request";

export async function toggleDemoStatus(form: FormData) {
  const ctx = await requireCtx({ allowLocked: true });
  if (!isAdminEmail(ctx.user.email)) return;
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return;
  await db.update(demoRequests).set({ status: sql`case when ${demoRequests.status} = 'yeni' then 'gorusuldu' else 'yeni' end` }).where(eq(demoRequests.id, id));
  revalidatePath("/panel/talepler");
}

export type SupportResetState = { error?: string; link?: string };

/**
 * Şifresini unutan firma sahipleri için. Kayıtta e-posta doğrulaması olmadığından yönetici e-postası tek başına
 * yeterli sayılmaz; yalnızca sunucuda tanımlı SUPPORT_RESET_KEY (16+ karakter) de istenir. Tanımsızsa kapalıdır.
 */
export async function supportResetLink(_: SupportResetState, form: FormData): Promise<SupportResetState> {
  const ctx = await requireCtx({ allowLocked: true });
  if (!isAdminEmail(ctx.user.email)) return { error: "Yetkiniz yok." };
  const key = process.env.SUPPORT_RESET_KEY?.trim() ?? "";
  if (key.length < 16) return { error: "Önce sunucuda SUPPORT_RESET_KEY (en az 16 karakter) tanımlayın." };
  const h = (v: string) => createHash("sha256").update(v).digest();
  if (!timingSafeEqual(h(String(form.get("key") ?? "").trim()), h(key))) return { error: "Destek anahtarı hatalı." };
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (!user) return { error: "Bu e-postayla kullanıcı yok." };
  console.info(`[sifre] destek bağlantısı: yönetici=${ctx.user.id} kullanıcı=${user.id}`);
  return { link: (await resetLink(user.id)) ?? undefined };
}
