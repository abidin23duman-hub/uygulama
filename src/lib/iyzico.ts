import "server-only";
import { randomBytes } from "node:crypto";
import { iyzicoAuth } from "./billing";

/**
 * iyzico abonelik API istemcisi. Anahtarlar: IYZICO_API_KEY, IYZICO_SECRET_KEY.
 * IYZICO_BASE_URL boşsa sandbox kullanılır (https://sandbox-api.iyzipay.com); canlıda https://api.iyzipay.com.
 */
export type BillingMode = "iyzico" | "test" | "off";

export function billingMode(): BillingMode {
  if (process.env.IYZICO_API_KEY && process.env.IYZICO_SECRET_KEY) return "iyzico";
  // Anahtar yoksa geliştirmede (veya açıkça izin verilmişse) ödeme taklit edilir
  if (process.env.NODE_ENV !== "production" || process.env.BILLING_TEST_MODE === "1") return "test";
  return "off";
}

const base = () => (process.env.IYZICO_BASE_URL || "https://sandbox-api.iyzipay.com").replace(/\/+$/, "");
export const isSandbox = () => base().includes("sandbox");

type IyziResponse = { status: "success" | "failure"; errorCode?: string; errorMessage?: string; [k: string]: unknown };

export async function iyzico<T extends IyziResponse = IyziResponse>(method: "GET" | "POST", path: string, body?: object): Promise<T> {
  const json = body ? JSON.stringify(body) : "";
  const rnd = Date.now().toString() + randomBytes(6).toString("hex");
  const res = await fetch(base() + path, {
    method,
    headers: {
      Authorization: iyzicoAuth(process.env.IYZICO_API_KEY!, process.env.IYZICO_SECRET_KEY!, path, json, rnd),
      "x-iyzi-rnd": rnd,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: body ? json : undefined,
    signal: AbortSignal.timeout(20000),
  });
  const data = (await res.json().catch(() => ({ status: "failure", errorMessage: `HTTP ${res.status}` }))) as T;
  return data;
}

export type Customer = { name: string; surname: string; email: string; gsmNumber: string; identityNumber: string; billingAddress: { contactName: string; city: string; country: string; address: string } };

export const initCheckout = (o: { planRef: string; callbackUrl: string; conversationId: string; customer: Customer }) =>
  iyzico<IyziResponse & { token?: string; checkoutFormContent?: string; tokenExpireTime?: number }>("POST", "/v2/subscription/checkoutform/initialize", {
    locale: "tr", conversationId: o.conversationId, callbackUrl: o.callbackUrl,
    pricingPlanReferenceCode: o.planRef, subscriptionInitialStatus: "ACTIVE", customer: o.customer,
  });

export type CheckoutResult = IyziResponse & { data?: { referenceCode: string; customerReferenceCode: string; subscriptionStatus: string; pricingPlanReferenceCode: string; startDate?: number; endDate?: number } };
export const retrieveCheckout = (token: string) => iyzico<CheckoutResult>("GET", `/v2/subscription/checkoutform/${encodeURIComponent(token)}`);

export const cancelSubscription = (ref: string) => iyzico("POST", `/v2/subscription/subscriptions/${encodeURIComponent(ref)}/cancel`, {});
export const getSubscription = (ref: string) => iyzico<IyziResponse & { data?: { items?: { subscriptionStatus: string; pricingPlanReferenceCode: string; orders?: { startPeriod?: number; endPeriod?: number; orderStatus?: string }[] }[] } }>("GET", `/v2/subscription/subscriptions/${encodeURIComponent(ref)}`);
