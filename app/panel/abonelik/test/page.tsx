import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireCtx } from "@/lib/auth";
import { billingMode } from "@/lib/iyzico";
import { PLAN_IDS, planOf, type PlanId } from "@/lib/plans";
import { Card } from "@/components/ui";
import { PageHead } from "@/components/header";
import { confirmTestPayment } from "../actions";

export const metadata: Metadata = { title: "Test ödemesi" };

/** Ödeme anahtarı yokken (geliştirme) iyzico formunun yerine geçer. Canlıda açılmaz. */
export default async function TestPayment({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const ctx = await requireCtx({ allowLocked: true });
  const { plan } = await searchParams;
  if (billingMode() !== "test" || ctx.role !== "owner" || !PLAN_IDS.includes(plan as PlanId)) redirect("/panel/abonelik");
  const p = planOf(plan);
  return (
    <>
      <PageHead title="Test ödemesi" sub="Gerçek ödeme alınmaz" />
      <Card title={`${p.name} planı, ${p.price.toLocaleString("tr-TR")} ₺ / ay`} note="iyzico anahtarları tanımlanınca bu adımın yerine iyzico'nun kart formu açılır.">
        <form action={confirmTestPayment}><input type="hidden" name="plan" value={p.id} /><button type="submit" id="test-onay">Ödemeyi onayla (test)</button></form>
      </Card>
    </>
  );
}
