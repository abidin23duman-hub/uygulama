import { and, eq, isNull } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { retrieveCheckout } from "@/lib/iyzico";
import type { PlanId } from "@/lib/plans";
import { activate } from "@/lib/subscription";
import { publicUrl } from "@/lib/public-url";

/**
 * iyzico ödeme formu bitince tarayıcıyı buraya POST eder (token). Oturum çerezine güvenmeden
 * token'ı iyzico'dan doğrular, başlatılan ödeme kaydından firmayı bulur ve aboneliği açar.
 */
export async function POST(req: Request) {
  const back = (q: string) => Response.redirect(new URL(`/panel/abonelik?odeme=${q}`, publicUrl() || req.url), 303);
  const form = await req.formData().catch(() => null);
  const token = String(form?.get("token") ?? "");
  if (!token) return back("hata");
  const co = await db.query.billingCheckouts.findFirst({ where: and(eq(s.billingCheckouts.token, token), isNull(s.billingCheckouts.completedAt)) });
  if (!co) return back("hata");
  const r = await retrieveCheckout(token).catch(() => null);
  if (!r || r.status !== "success" || !r.data || r.data.subscriptionStatus !== "ACTIVE") return back("hata");
  await activate(co.tenantId, co.plan as PlanId, { subscription: r.data.referenceCode, customer: r.data.customerReferenceCode });
  await db.update(s.billingCheckouts).set({ completedAt: new Date() }).where(eq(s.billingCheckouts.token, token));
  return back("ok");
}
