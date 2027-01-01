import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireCtx } from "@/lib/auth";
import { billingMode, isSandbox } from "@/lib/iyzico";
import { planOf, plans } from "@/lib/plans";
import { Card, Chip } from "@/components/ui";
import { PageHead } from "@/components/header";
import { cancel } from "./actions";
import { CheckoutForm } from "./forms";

export const metadata: Metadata = { title: "Abonelik" };

const day = (d: Date | null) => (d ? d.toLocaleDateString("tr-TR", { timeZone: "Europe/Istanbul", day: "numeric", month: "long", year: "numeric" }) : "—");

const MSG: Record<string, [string, string]> = {
  ok: ["up", "Ödeme alındı, aboneliğiniz başladı. Teşekkür ederiz."],
  hata: ["dn", "Ödeme tamamlanamadı. Kart bilgilerinizi kontrol edip tekrar deneyin."],
  iptal: ["up", "Abonelik iptal edildi. Ödenmiş dönem sonuna kadar panel açık kalır."],
  "iptal-hata": ["dn", "İptal işlemi iyzico'da tamamlanamadı. Lütfen tekrar deneyin."],
};

export default async function Billing({ searchParams }: { searchParams: Promise<{ odeme?: string }> }) {
  const ctx = await requireCtx({ allowLocked: true });
  const { odeme } = await searchParams;
  const a = ctx.access, plan = planOf(ctx.tenant.plan), owner = ctx.role === "owner", mode = billingMode();
  const status = {
    trial: <><Chip kind="warn">Deneme</Chip> Deneme süresinin bitmesine <b>{a.daysLeft} gün</b> var ({day(a.until)}).</>,
    active: <><Chip kind="ok">Aktif</Chip> <b>{plan.name}</b> planı. Sonraki ödeme {day(ctx.tenant.paidUntil)}.</>,
    grace: <><Chip kind="bad">Ödeme alınamadı</Chip> Panel {day(a.until)} tarihine kadar açık. Kartınızı kontrol edin veya yeniden abone olun.</>,
    canceled: <><Chip kind="warn">İptal edildi</Chip> Panel {day(a.until)} tarihine kadar açık.</>,
    locked: <><Chip kind="bad">Erişim kapalı</Chip> {ctx.tenant.billingStatus === "trial" ? "Deneme süresi sona erdi." : "Abonelik sona erdi."} Verileriniz silinmedi; abonelik başlayınca kaldığınız yerden devam edersiniz.</>,
  }[a.state];
  const saved = canBuy0() ? (await db.query.tenants.findFirst({ where: eq(schema.tenants.id, ctx.tenant.id), columns: { billingInfo: true } }))?.billingInfo : null;
  const info = saved ?? { name: ctx.user.name.split(" ")[0], surname: ctx.user.name.split(" ").slice(1).join(" "), company: ctx.tenant.name, city: ctx.tenant.city ?? "" };
  function canBuy0() { return owner && !ctx.app && mode !== "off" && a.state !== "active"; }
  const canBuy = canBuy0();

  return (
    <>
      <PageHead title="Abonelik" sub={ctx.tenant.name} />
      {odeme && MSG[odeme] && <p className={MSG[odeme][0]} role="status" style={{ fontWeight: 700, margin: "0 0 14px" }} id="odeme-msg">{MSG[odeme][1]}</p>}
      <Card title="Durum" className="mb"><p style={{ margin: 0, lineHeight: 1.7 }} id="abonelik-durum">{status}</p>
        {ctx.app && <p className="note" style={{ marginTop: 10 }}>Abonelik işlemleri bu uygulamadan yapılmaz. Firma sahibi aboneliği hesabı üzerinden yönetir.</p>}
        {!ctx.app && owner && mode === "off" && a.state !== "active" && <p className="note" style={{ marginTop: 10 }}>Ödeme altyapısı henüz yapılandırılmadı. Abonelik için bizimle iletişime geçin.</p>}
        {!ctx.app && !owner && <p className="note" style={{ marginTop: 10 }}>Aboneliği firma sahibi yönetir.</p>}
        {!ctx.app && owner && a.state === "active" && <form action={cancel} style={{ marginTop: 12 }}><button className="ghost" type="submit" id="abonelik-iptal">Aboneliği iptal et</button><span className="hint" style={{ marginLeft: 10 }}>Ödenmiş dönem sonuna kadar panel açık kalır. Plan değişikliği için destek ekibimize yazın.</span></form>}
        {owner && a.state === "locked" && <p style={{ marginTop: 10 }}><a href="/panel/ayarlar/disa-aktar" download>Verilerimi Excel olarak indir</a></p>}
      </Card>
      {canBuy && (
        <Card title={a.state === "trial" ? "Abone olun" : "Aboneliği başlatın"} note={mode === "iyzico" && isSandbox() ? "iyzico sandbox ortamı: test kartlarıyla ödeme yapılır, gerçek tahsilat olmaz." : mode === "test" ? "Ödeme anahtarı tanımlı değil; ödeme adımı taklit edilir." : undefined}>
          <CheckoutForm plans={plans()} current={ctx.tenant.plan} info={info} testMode={mode === "test"} />
        </Card>
      )}
    </>
  );
}
