import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { accessOf, addMonth, iyzicoAuth, iyzicoWebhookSignature } from "../src/lib/billing";
import { plans, planOf, trialDays, iyzicoPlanRef } from "../src/lib/plans";

const now = new Date("2026-12-12T10:00:00Z");
const d = (s: string) => new Date(s);

test("erişim kuralları", () => {
  assert.deepEqual(accessOf({ billingStatus: "trial", trialEndsAt: d("2026-12-20T10:00:00Z"), paidUntil: null }, now).state, "trial");
  assert.equal(accessOf({ billingStatus: "trial", trialEndsAt: d("2026-12-20T10:00:00Z"), paidUntil: null }, now).daysLeft, 8);
  assert.equal(accessOf({ billingStatus: "trial", trialEndsAt: d("2026-12-11T10:00:00Z"), paidUntil: null }, now).ok, false);
  assert.equal(accessOf({ billingStatus: "active", trialEndsAt: d("2026-01-01"), paidUntil: d("2027-01-01") }, now).state, "active");
  // Yenileme bildirimi gecikirse 3 gün ek süre
  assert.equal(accessOf({ billingStatus: "active", trialEndsAt: d("2026-01-01"), paidUntil: d("2026-12-10T12:00:00Z") }, now).state, "grace");
  assert.equal(accessOf({ billingStatus: "active", trialEndsAt: d("2026-01-01"), paidUntil: d("2026-12-08T12:00:00Z") }, now).ok, false);
  assert.equal(accessOf({ billingStatus: "past_due", trialEndsAt: d("2026-01-01"), paidUntil: d("2026-12-11T00:00:00Z") }, now).state, "grace");
  assert.equal(accessOf({ billingStatus: "canceled", trialEndsAt: d("2026-01-01"), paidUntil: d("2026-12-30") }, now).state, "canceled");
  assert.equal(accessOf({ billingStatus: "canceled", trialEndsAt: d("2026-01-01"), paidUntil: d("2026-12-01") }, now).ok, false);
  // İptal edilmiş ama hâlâ deneme süresinde olan firma
  assert.equal(accessOf({ billingStatus: "canceled", trialEndsAt: d("2026-12-30"), paidUntil: null }, now).ok, false);
});

test("aylık dönem", () => {
  assert.equal(addMonth(d("2026-01-31T09:00:00Z")).toISOString(), "2026-02-28T09:00:00.000Z");
  assert.equal(addMonth(d("2026-12-12T09:00:00Z")).toISOString(), "2027-01-12T09:00:00.000Z");
});

test("iyzico imzaları", () => {
  // iyzipay-node kütüphanesiyle aynı hesap
  const body = JSON.stringify({ locale: "tr" });
  const h = iyzicoAuth("api", "secret", "/v2/subscription/checkoutform/initialize", body, "123");
  const sig = createHmac("sha256", "secret").update("123/v2/subscription/checkoutform/initialize" + body).digest("hex");
  assert.equal(h, "IYZWSv2 " + Buffer.from(`apiKey:api&randomKey:123&signature:${sig}`).toString("base64"));
  const e = { iyziEventType: "subscription.order.success", subscriptionReferenceCode: "s1", orderReferenceCode: "o1", customerReferenceCode: "c1" };
  assert.equal(iyzicoWebhookSignature("m", "k", e), createHmac("sha256", "k").update("mksubscription.order.successs1o1c1").digest("hex"));
});

test("planlar ortam değişkeniyle değişir", () => {
  assert.deepEqual(plans({}).map((p) => p.price), [2500, 6000, 12000]);
  assert.equal(plans({ PLAN_PROFESYONEL_TL: "6500" })[1].price, 6500);
  assert.equal(plans({ PLAN_PROFESYONEL_TL: "abc" })[1].price, 6000);
  assert.equal(planOf("yok", {}).id, "baslangic");
  assert.equal(trialDays({}), 14);
  assert.equal(trialDays({ TRIAL_DAYS: "30" }), 30);
  assert.equal(iyzicoPlanRef("kurumsal", { IYZICO_PLAN_KURUMSAL: "ref-k" }), "ref-k");
  assert.equal(iyzicoPlanRef("kurumsal", {}), null);
});
