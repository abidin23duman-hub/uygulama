"use server";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { db, schema as s } from "@/db";
import { clearSession, requireCtx } from "@/lib/auth";
import { deleteTenant, deleteUser, soleOwnedFirms } from "@/lib/account";

export type DeleteState = { error?: string };

export async function deleteAccount(_: DeleteState, form: FormData): Promise<DeleteState> {
  const ctx = await requireCtx({ allowLocked: true });
  if (form.get("onay") !== "on") return { error: "Silme işlemini onaylamak için kutuyu işaretleyin." };
  const user = await db.query.users.findFirst({ where: eq(s.users.id, ctx.user.id) });
  if (!user || !(await bcrypt.compare(String(form.get("password") ?? ""), user.passwordHash))) return { error: "Şifre hatalı." };
  const firms = await soleOwnedFirms(user.id);
  const blocking = firms.filter((f) => f.otherMembers > 0);
  if (blocking.length) return { error: `Önce şu firmaların sahipliğini devredin veya firmayı silin: ${blocking.map((f) => f.name).join(", ")}.` };
  try {
    for (const f of firms) await deleteTenant(f.id);
  } catch (e) {
    return { error: (e as Error).message };
  }
  await deleteUser(user.id);
  await clearSession();
  redirect("/giris?silindi=hesap");
}
