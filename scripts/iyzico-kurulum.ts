/**
 * iyzico'da abonelik ürününü ve üç aylık ödeme planını oluşturur, .env'ye yazılacak referans kodlarını yazdırır.
 * Çalıştırma: IYZICO_API_KEY=... IYZICO_SECRET_KEY=... [IYZICO_BASE_URL=https://api.iyzipay.com] npx tsx scripts/iyzico-kurulum.ts
 * Fiyatlar src/lib/plans.ts'ten (PLAN_*_TL ile değiştirilebilir) alınır. Fiyat değişirse yeni plan oluşturup kodu güncelleyin.
 */
import { randomBytes } from "node:crypto";
import { iyzicoAuth } from "../src/lib/billing";
import { plans } from "../src/lib/plans";

const key = process.env.IYZICO_API_KEY, secret = process.env.IYZICO_SECRET_KEY;
const base = (process.env.IYZICO_BASE_URL || "https://sandbox-api.iyzipay.com").replace(/\/+$/, "");
if (!key || !secret) { console.error("IYZICO_API_KEY ve IYZICO_SECRET_KEY gerekli."); process.exit(1); }

async function post(path: string, body: object) {
  const json = JSON.stringify(body), rnd = Date.now() + randomBytes(6).toString("hex");
  const r = await fetch(base + path, { method: "POST", headers: { Authorization: iyzicoAuth(key!, secret!, path, json, rnd), "x-iyzi-rnd": rnd, "Content-Type": "application/json" }, body: json });
  const d = await r.json();
  if (d.status !== "success") throw new Error(`${path}: ${d.errorCode ?? ""} ${d.errorMessage ?? JSON.stringify(d)}`);
  return d.data;
}

async function main() {
  console.log(`iyzico: ${base}`);
  const product = await post("/v2/subscription/products", { locale: "tr", name: "Pusula yönetim paneli", description: "Distribütörler için günlük yönetim paneli, aylık abonelik" });
  console.log(`Ürün: ${product.referenceCode}\n\n.env için:`);
  for (const p of plans()) {
    const plan = await post(`/v2/subscription/products/${product.referenceCode}/pricing-plans`, {
      locale: "tr", name: `${p.name} (aylık)`, price: p.price.toFixed(1), currencyCode: "TRY",
      paymentInterval: "MONTHLY", paymentIntervalCount: 1, planPaymentType: "RECURRING",
    });
    console.log(`IYZICO_PLAN_${p.id.toUpperCase()}=${plan.referenceCode}`);
  }
}

main().catch((e) => { console.error(e.message); process.exit(1); });
