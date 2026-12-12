import { createHmac } from "node:crypto";

/** Ödeme alınamadığında erişimin kesilmeden önce tanınan ek süre. */
export const GRACE_DAYS = 3;

export type BillingStatus = "trial" | "active" | "past_due" | "canceled";
export type Access = {
  ok: boolean;
  /** trial: deneme sürüyor; active: ödendi; grace: ödeme alınamadı, ek süre; canceled: iptal edildi, dönem sonuna kadar açık; locked: kapalı */
  state: "trial" | "active" | "grace" | "canceled" | "locked";
  /** Erişimin süreceği gün sayısı (deneme ya da dönem sonu); kilitliyse 0 */
  daysLeft: number;
  until: Date | null;
};

const DAY = 864e5;
const left = (until: Date, now: Date) => Math.max(0, Math.ceil((until.getTime() - now.getTime()) / DAY));

export function accessOf(t: { billingStatus: string; trialEndsAt: Date; paidUntil: Date | null }, now = new Date()): Access {
  const paid = t.paidUntil;
  if (t.billingStatus === "active" && paid) {
    if (paid >= now) return { ok: true, state: "active", daysLeft: left(paid, now), until: paid };
    // Yenileme bildirimi gecikmiş olabilir: ek süre boyunca açık
    const g = new Date(paid.getTime() + GRACE_DAYS * DAY);
    if (g >= now) return { ok: true, state: "grace", daysLeft: left(g, now), until: g };
  }
  if (t.billingStatus === "past_due" && paid) {
    const g = new Date(paid.getTime() + GRACE_DAYS * DAY);
    if (g >= now) return { ok: true, state: "grace", daysLeft: left(g, now), until: g };
  }
  if (t.billingStatus === "canceled" && paid && paid >= now) return { ok: true, state: "canceled", daysLeft: left(paid, now), until: paid };
  if (t.billingStatus === "trial" && t.trialEndsAt >= now) return { ok: true, state: "trial", daysLeft: left(t.trialEndsAt, now), until: t.trialEndsAt };
  return { ok: false, state: "locked", daysLeft: 0, until: null };
}

/** Bir aylık dönem sonu: aynı gün, bir sonraki ay (ay sonu taşmalarını kırpar). */
export function addMonth(d: Date) {
  const r = new Date(d);
  const day = r.getUTCDate();
  r.setUTCDate(1);
  r.setUTCMonth(r.getUTCMonth() + 1);
  const last = new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate();
  r.setUTCDate(Math.min(day, last));
  return r;
}

/** iyzico IYZWSv2 Authorization başlığı: HMAC-SHA256(randomKey + path + body, secretKey). */
export function iyzicoAuth(apiKey: string, secretKey: string, path: string, body: string, randomKey: string) {
  const signature = createHmac("sha256", secretKey).update(randomKey + path + body).digest("hex");
  return "IYZWSv2 " + Buffer.from(`apiKey:${apiKey}&randomKey:${randomKey}&signature:${signature}`).toString("base64");
}

/** Abonelik bildirimi imzası (X-IYZ-SIGNATURE-V3). */
export function iyzicoWebhookSignature(merchantId: string, secretKey: string, e: { iyziEventType: string; subscriptionReferenceCode: string; orderReferenceCode: string; customerReferenceCode: string }) {
  return createHmac("sha256", secretKey)
    .update(merchantId + secretKey + e.iyziEventType + e.subscriptionReferenceCode + e.orderReferenceCode + e.customerReferenceCode)
    .digest("hex");
}
