"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema as s } from "@/db";
import { requireCtx, setSession } from "@/lib/auth";
import { SECTORS } from "@/lib/sectors";
import { createTenant, FirmFields, loadDemo, removeDemo } from "@/lib/tenant-setup";

export type FirmState = { error?: string; ok?: string; values?: Record<string, string> };

const vals = (form: FormData) => Object.fromEntries(["firm", "city", "sector", "demo"].map((k) => [k, String(form.get(k) ?? "")]));

export async function updateFirm(_: FirmState, form: FormData): Promise<FirmState> {
  const ctx = await requireCtx();
  const values = vals(form);
  if (ctx.role !== "owner") return { error: "Firma bilgilerini yalnızca firma sahibi değiştirebilir.", values };
  const p = FirmFields.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0].message, values };
  const { firm, city, sector } = p.data;
  const changed = sector !== ctx.tenant.sector;
  await db.update(s.tenants).set({ name: firm, city, sector }).where(eq(s.tenants.id, ctx.tenant.id));
  // Örnek verili firmada sektör değişirse örnek veri yeni sektöre göre baştan kurulur.
  if (changed && ctx.tenant.demoData) {
    await removeDemo(ctx.tenant.id);
    await loadDemo(ctx.tenant.id, sector, ctx.user.id);
  }
  revalidatePath("/panel", "layout");
  return {
    ok: changed ? `Kaydedildi. Sektör ${SECTORS[sector].label} oldu${ctx.tenant.demoData ? ", örnek veriler bu sektöre göre yenilendi" : ""}.` : "Kaydedildi.",
    values,
  };
}

async function isEmpty(tid: string) {
  const [a, b] = await Promise.all([
    db.select({ id: s.sales.id }).from(s.sales).where(eq(s.sales.tenantId, tid)).limit(1),
    db.select({ id: s.customers.id }).from(s.customers).where(eq(s.customers.tenantId, tid)).limit(1),
  ]);
  return !a.length && !b.length;
}

export async function demoData(form: FormData) {
  const ctx = await requireCtx();
  if (ctx.role !== "owner") return;
  const op = String(form.get("op") ?? "");
  // Yalnızca örnek verili firmada silinir; gerçek veri bu yolla silinemez.
  if (op === "sil" && ctx.tenant.demoData) await removeDemo(ctx.tenant.id);
  if (op === "yukle" && !ctx.tenant.demoData && (await isEmpty(ctx.tenant.id))) await loadDemo(ctx.tenant.id, FirmFields.shape.sector.parse(ctx.tenant.sector), ctx.user.id);
  revalidatePath("/panel", "layout");
}

export async function addFirm(_: FirmState, form: FormData): Promise<FirmState> {
  const ctx = await requireCtx();
  const values = vals(form);
  const p = FirmFields.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0].message, values };
  const tid = await createTenant({ name: p.data.firm, city: p.data.city, sector: p.data.sector, ownerId: ctx.user.id, demo: form.get("demo") === "on" });
  await setSession(ctx.user.id, tid);
  redirect("/panel");
}
