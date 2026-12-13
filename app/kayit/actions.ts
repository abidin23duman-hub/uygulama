"use server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { setSession } from "@/lib/auth";
import { createTenant, FirmFields, loadDemo } from "@/lib/tenant-setup";

export type RegisterState = { error?: string; values?: Record<string, string> };

const Register = FirmFields.extend({
  name: z.string().trim().min(2, "Adınızı girin").max(80),
  email: z.string().trim().toLowerCase().email("Geçerli bir e-posta girin"),
  password: z.string().min(8, "Şifre en az 8 karakter olmalı").max(200),
});

export async function register(_: RegisterState, form: FormData): Promise<RegisterState> {
  const values = Object.fromEntries(["firm", "city", "sector", "name", "email", "demo"].map((k) => [k, String(form.get(k) ?? "")]));
  const p = Register.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0].message, values };
  const d = p.data;
  if (form.get("password") !== form.get("password2")) return { error: "Şifreler aynı değil.", values };
  const exists = await db.query.users.findFirst({ where: eq(s.users.email, d.email) });
  let userId: string;
  let created = false;
  if (exists) {
    // Önceki bir kayıt denemesi kullanıcıyı oluşturup firma aşamasında yarıda kaldıysa, aynı şifreyle tekrar denemeye izin ver.
    const member = await db.query.memberships.findFirst({ where: eq(s.memberships.userId, exists.id) });
    if (member || !(await bcrypt.compare(d.password, exists.passwordHash))) {
      return { error: "Bu e-posta ile bir hesap var. Giriş yapıp Firma ayarlarından yeni firma ekleyebilirsiniz.", values };
    }
    userId = exists.id;
  } else {
    const [user] = await db.insert(s.users).values({ email: d.email, name: d.name, passwordHash: await bcrypt.hash(d.password, 10) }).returning({ id: s.users.id });
    userId = user.id;
    created = true;
  }
  let tid: string;
  try {
    tid = await createTenant({ name: d.firm, city: d.city, sector: d.sector, ownerId: userId, demo: false });
  } catch (err) {
    // Firma açılamadıysa yarım hesap bırakma; kullanıcı aynı e-postayla yeniden deneyebilsin.
    if (created) await db.delete(s.users).where(eq(s.users.id, userId)).catch(() => {});
    console.error("[kayit] Firma oluşturulamadı:", err);
    return { error: "Firma oluşturulamadı, lütfen tekrar deneyin.", values };
  }
  if (form.get("demo") === "on") {
    // Örnek veri yüklenemese de hesap kullanılabilir; Firma ayarlarından sonradan yüklenebilir.
    await loadDemo(tid, d.sector, userId).catch((err) => console.error("[kayit] Örnek veri yüklenemedi:", err));
  }
  await setSession(userId, tid);
  redirect("/panel");
}
