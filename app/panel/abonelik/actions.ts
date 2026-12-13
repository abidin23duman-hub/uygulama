"use server";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { requireCtx } from "@/lib/auth";
import { billingMode, cancelSubscription, initCheckout } from "@/lib/iyzico";
import { iyzicoPlanRef, PLAN_IDS, type PlanId } from "@/lib/plans";
import { activate, markCanceled } from "@/lib/subscription";
import { publicUrl } from "@/lib/public-url";

export type CheckoutState = { error?: string; checkout?: string; values?: Record<string, string> };

const Billing = z.object({
  plan: z.enum(PLAN_IDS, { message: "Plan seçin" }),
  name: z.string().trim().min(2, "Adınızı girin").max(60),
  surname: z.string().trim().min(2, "Soyadınızı girin").max(60),
  company: z.string().trim().min(2, "Fatura unvanını girin").max(120),
  phone: z.string().transform((v) => v.replace(/[\s()-]/g, "")).pipe(z.string().regex(/^(\+90|0)?5\d{9}$/, "Cep telefonunu 05xx xxx xx xx biçiminde girin")),
  taxId: z.string().trim().regex(/^\d{10,11}$/, "VKN (10 hane) veya TCKN (11 hane) girin"),
  taxOffice: z.string().trim().min(2, "Vergi dairesini girin").max(60),
  address: z.string().trim().min(8, "Fatura adresini girin").max(300),
  city: z.string().trim().min(2, "Şehri girin").max(40),
});
const FIELDS = ["plan", "name", "surname", "company", "phone", "taxId", "taxOffice", "address", "city"];

async function baseUrl() {
  const pub = publicUrl();
  if (pub) return pub;
  const h = await headers();
  return `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
}

export async function startCheckout(_: CheckoutState, form: FormData): Promise<CheckoutState> {
  const ctx = await requireCtx({ allowLocked: true });
  const values = Object.fromEntries(FIELDS.map((k) => [k, String(form.get(k) ?? "")]));
  if (ctx.app) return { error: "Abonelik işlemleri uygulama içinden yapılmaz.", values };
  if (ctx.role !== "owner") return { error: "Aboneliği yalnızca firma sahibi başlatabilir.", values };
  const p = Billing.safeParse(values);
  if (!p.success) return { error: p.error.issues[0].message, values };
  const b = p.data;
  const { plan: _plan, ...info } = values;
  await db.update(s.tenants).set({ billingInfo: info }).where(eq(s.tenants.id, ctx.tenant.id));
  const mode = billingMode();
  if (mode === "off") return { error: "Ödeme altyapısı henüz yapılandırılmadı.", values };
  if (mode === "test") redirect(`/panel/abonelik/test?plan=${b.plan}`);
  const planRef = iyzicoPlanRef(b.plan);
  if (!planRef) return { error: `Bu plan için iyzico ödeme planı tanımlı değil (IYZICO_PLAN_${b.plan.toUpperCase()}).`, values };
  const phone = "+90" + b.phone.replace(/^(\+90|0)/, "");
  const res = await initCheckout({
    planRef, conversationId: ctx.tenant.id, callbackUrl: `${await baseUrl()}/api/odeme/iyzico/donus`,
    customer: {
      name: b.name, surname: b.surname, email: ctx.user.email, gsmNumber: phone, identityNumber: b.taxId.padStart(11, "0"),
      billingAddress: { contactName: b.company, city: b.city, country: "Türkiye", address: b.address },
    },
  }).catch((e: Error) => ({ status: "failure" as const, errorMessage: e.message, token: undefined, checkoutFormContent: undefined }));
  if (res.status !== "success" || !res.token || !res.checkoutFormContent) return { error: `Ödeme formu açılamadı: ${res.errorMessage ?? "bilinmeyen hata"}`, values };
  await db.insert(s.billingCheckouts).values({ token: res.token, tenantId: ctx.tenant.id, plan: b.plan, userId: ctx.user.id });
  return { checkout: res.checkoutFormContent, values };
}

/** Yalnızca test modunda: ödeme formu yerine geçer. */
export async function confirmTestPayment(form: FormData) {
  const ctx = await requireCtx({ allowLocked: true });
  if (billingMode() !== "test" || ctx.role !== "owner" || ctx.app) redirect("/panel/abonelik");
  const plan = String(form.get("plan") ?? "") as PlanId;
  if (!PLAN_IDS.includes(plan)) redirect("/panel/abonelik");
  await activate(ctx.tenant.id, plan, { subscription: null });
  revalidatePath("/panel", "layout");
  redirect("/panel/abonelik?odeme=ok");
}

export async function cancel() {
  const ctx = await requireCtx({ allowLocked: true });
  if (ctx.role !== "owner" || ctx.app) return;
  if (billingMode() === "iyzico" && ctx.tenant.iyzicoSubscriptionRef) {
    const r = await cancelSubscription(ctx.tenant.iyzicoSubscriptionRef);
    if (r.status !== "success") redirect("/panel/abonelik?odeme=iptal-hata");
  }
  await markCanceled(ctx.tenant.id);
  revalidatePath("/panel", "layout");
  redirect("/panel/abonelik?odeme=iptal");
}
