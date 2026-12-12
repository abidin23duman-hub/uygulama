import type { Metadata } from "next";
import Link from "next/link";
import { plans, trialDays } from "@/lib/plans";
import { CtaBand, Faq } from "../parts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Fiyatlar", description: "Taahhütsüz aylık abonelik. Başlangıç, Profesyonel ve Kurumsal planlar, 14 gün ücretsiz deneme." };

const BILLING_FAQ: [string, string][] = [
  ["Deneme için kart bilgisi gerekiyor mu?", "Hayır. Kayıt olur, sektörünüzü seçer ve hemen kullanmaya başlarsınız. Deneme bitince devam etmek isterseniz plan seçip ödeme bilgilerinizi girersiniz."],
  ["Deneme bitince verilerim silinir mi?", "Hayır. Panel kapanır ama verileriniz durur. Abone olduğunuz anda kaldığınız yerden devam edersiniz."],
  ["Ödemeyi nasıl yapıyorum?", "Kredi kartı veya banka kartıyla, iyzico güvencesinde aylık otomatik ödeme. Kart bilgileriniz bizim sunucularımızda tutulmaz."],
  ["Nasıl iptal ederim, iade var mı?", "Panelin Abonelik sayfasından tek tuşla iptal edersiniz. Ödenmiş ayın sonuna kadar kullanmaya devam edersiniz; kısmi ay iadesi yapılmaz."],
  ["Planı sonradan değiştirebilir miyim?", "Evet. Yükseltme hemen geçerli olur, bir sonraki ödemede yeni fiyat uygulanır."],
  ["Kurulum ücreti var mı?", "Excel ile kendiniz başlarsanız yok. ERP bağlantısını ve ilk eğitimi bizim yapmamızı isterseniz tek seferlik kurulum ücreti teklifle belirlenir."],
];

export default function Pricing() {
  const p = plans();
  return (
    <>
      <section className="page-h"><div className="wrap">
        <span className="eyebrow" style={{ color: "var(--acc)" }}>Fiyatlar</span>
        <h1>Taahhütsüz aylık abonelik</h1>
        <p>{trialDays()} gün ücretsiz deneyin, kart bilgisi gerekmez. Beğenmezseniz hiçbir şey ödemezsiniz.</p>
      </div></section>
      <section className="sec" style={{ paddingTop: 24 }}><div className="wrap">
        <div className="prices">{p.map((x) => (
          <div className={`price${x.id === "profesyonel" ? " pop" : ""}`} key={x.id}>
            {x.id === "profesyonel" && <span className="tag">En çok tercih edilen</span>}
            <h3>{x.name}</h3>
            <div className="amt">{x.price.toLocaleString("tr-TR")} ₺{x.id === "kurumsal" && "+"} <small>/ ay</small></div>
            {x.note && <p className="note-s" style={{ margin: 0 }}>{x.note}</p>}
            <ul>{x.features.map((f) => <li key={f}>{f}</li>)}</ul>
            {x.id === "kurumsal" ? <Link className="btn sec" href="/demo">Teklif isteyin</Link> : <Link className={`btn ${x.id === "profesyonel" ? "pri" : "sec"}`} href="/kayit">Ücretsiz deneyin</Link>}
          </div>
        ))}</div>
        <p className="note-s">Fiyatlar aylık olup KDV hariçtir. Her ay firmanız adına fatura düzenlenir.</p>
      </div></section>
      <section className="sec alt" id="sss"><div className="wrap">
        <h2>Abonelik hakkında sık sorulanlar</h2>
        <p className="intro">Ürünle ilgili sorular için <Link href="/#sss">ana sayfadaki SSS</Link> bölümüne bakın.</p>
        <Faq items={BILLING_FAQ} />
      </div></section>
      <CtaBand />
    </>
  );
}
