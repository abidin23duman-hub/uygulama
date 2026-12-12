import { timingSafeEqual } from "node:crypto";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { iyzicoWebhookSignature } from "@/lib/billing";
import { getSubscription } from "@/lib/iyzico";
import { markCanceled, markPastDue, renew } from "@/lib/subscription";

type Event = { iyziReferenceCode: string; iyziEventType: string; subscriptionReferenceCode: string; orderReferenceCode: string; customerReferenceCode: string };

/**
 * iyzico abonelik bildirimleri (subscription.order.success / failure). Merchant panelinde bildirim adresi olarak
 * {PUBLIC_URL}/api/odeme/iyzico/bildirim girilir. IYZICO_MERCHANT_ID tanımlıysa X-IYZ-SIGNATURE-V3 imzası zorunludur.
 * İmzadan bağımsız olarak abonelik durumu her seferinde iyzico'dan sorgulanır; bildirimin içeriğine tek başına güvenilmez.
 */
export async function POST(req: Request) {
  const e = (await req.json().catch(() => null)) as Event | null;
  if (!e?.iyziReferenceCode || !e.subscriptionReferenceCode || !e.iyziEventType) return Response.json({ error: "Geçersiz bildirim" }, { status: 400 });
  const merchant = process.env.IYZICO_MERCHANT_ID, secret = process.env.IYZICO_SECRET_KEY;
  if (merchant && secret) {
    const got = Buffer.from(req.headers.get("x-iyz-signature-v3") ?? "");
    const want = Buffer.from(iyzicoWebhookSignature(merchant, secret, e));
    if (got.length !== want.length || !timingSafeEqual(got, want)) return Response.json({ error: "İmza geçersiz" }, { status: 401 });
  }
  const t = await db.query.tenants.findFirst({ where: eq(s.tenants.iyzicoSubscriptionRef, e.subscriptionReferenceCode) });
  // Aynı bildirim tekrar gelirse yalnızca bir kez işlenir
  const seen = await db.query.billingEvents.findFirst({ where: eq(s.billingEvents.id, e.iyziReferenceCode) });
  const log = () => db.insert(s.billingEvents).values({ id: e.iyziReferenceCode, tenantId: t?.id ?? null, type: e.iyziEventType, payload: e as unknown as Record<string, unknown> }).onConflictDoNothing();
  if (seen) return Response.json({ ok: true });
  if (!t) { await log(); return Response.json({ ok: true }); }
  const sub = await getSubscription(e.subscriptionReferenceCode).catch(() => null);
  const status = sub?.status === "success" ? sub.data?.items?.[0]?.subscriptionStatus : undefined;
  if (!status) return Response.json({ error: "Abonelik doğrulanamadı" }, { status: 502 }); // iyzico tekrar dener
  if (e.iyziEventType === "subscription.order.success" && status === "ACTIVE") await renew(t.id);
  else if (status === "UNPAID" || e.iyziEventType === "subscription.order.failure") await markPastDue(t.id);
  else if (status === "CANCELED" || status === "EXPIRED") await markCanceled(t.id);
  await log();
  return Response.json({ ok: true });
}
