import Link from "next/link";

export const Logo = ({ size = 28, light = false }: { size?: number; light?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 28 28" aria-hidden="true">
    <circle cx="14" cy="14" r="12.5" fill="none" stroke={light ? "#e4ece2" : "currentColor"} strokeWidth="2" />
    <path d="M14 4l3.2 10L14 24l-3.2-10z" fill="#ff6c50" /><path d="M14 14l3.2 0L14 24z" fill="#b3321f" />
  </svg>
);

const ICONS: Record<string, string> = {
  pulse: "M3 12h4l3-8 4 16 3-8h4", bars: "M4 20V10M10 20V4M16 20v-7M22 20H2", card: "M3 7h18v12H3zM3 11h18M7 15h3",
  box: "M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9", trend: "M3 17l6-6 4 4 8-8M15 7h6v6",
  target: "M12 22a10 10 0 100-20 10 10 0 000 20zM12 18a6 6 0 100-12 6 6 0 000 12zM12 14a2 2 0 100-4 2 2 0 000 4z",
  plug: "M9 2v6M15 2v6M6 8h12v4a6 6 0 01-12 0zM12 18v4", phone: "M7 2h10v20H7zM11 18h2", shield: "M12 2l8 4v6c0 5-3.5 8.5-8 10-4.5-1.5-8-5-8-10V6z",
  clock: "M12 22a10 10 0 100-20 10 10 0 000 20zM12 6v6l4 2", users: "M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 11a4 4 0 100-8 4 4 0 000 8zM22 21v-2a4 4 0 00-3-3.9",
  file: "M14 2H6v20h12V6zM14 2v4h4M8 13h8M8 17h5",
};
export const Icon = ({ name }: { name: keyof typeof ICONS | string }) => (
  <span className="ic"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[name] ?? ICONS.pulse} /></svg></span>
);

export function CtaBand() {
  return (
    <section className="sec"><div className="wrap">
      <div className="cta-band">
        <div><h2>Yarın sabah rakamlarınızı tek ekranda görün</h2><p>14 gün ücretsiz, kart bilgisi gerekmez. Kendi verinizle ya da sektörünüze uygun örnek verilerle başlayın.</p></div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}><Link className="btn pri lg" href="/kayit">Ücretsiz deneyin</Link><Link className="btn ghost-d lg" href="/demo">Demo isteyin</Link></div>
      </div>
    </div></section>
  );
}

export const FAQ: [string, string][] = [
  ["Kurulum ne kadar sürer?", "Excel veya CSV ile aynı gün başlayabilirsiniz. Logo, Mikro veya Netsis bağlantısı için sunucunuza küçük bir bağlayıcı kurulur; çoğu firmada yarım günlük bir iş."],
  ["Verilerim nerede tutuluyor, güvende mi?", "Veriler şifreli bağlantıyla aktarılır, her firmanın verisi ayrı tutulur ve yalnızca o firmanın yetkili kullanıcıları görür. Bağlayıcı ERP'nizden yalnızca okuma yapar; hiçbir kaydı değiştirmez."],
  ["ERP'mi değiştirmem gerekiyor mu?", "Hayır. Pusula ERP'nizin yerine geçmez, üzerine oturur. Faturayı, irsaliyeyi ve muhasebeyi ERP'de kesmeye devam edersiniz; Pusula o veriyi yöneticinin her sabah bakacağı ekrana çevirir."],
  ["Hangi sektörler için uygun?", "Gıda, içecek, temizlik ve kozmetik, FMCG ve tütün, toptancı ve cash & carry, ilaç ve medikal depo, yapı malzemesi ve hırdavat, oto yedek parça, tarım, yem ve gübre ile market zincirleri. Firma açarken sektörünüzü seçersiniz; kanal adları ve ekranlar ona göre değişir."],
  ["Telefondan kullanılabiliyor mu?", "Evet. Panel telefonda da tam çalışır; Android ve iOS uygulaması da var. Saha ekibiniz rakip fiyatlarını telefondan girebilir."],
  ["Deneme süresinden sonra ne olur?", "14 günün sonunda abone olmazsanız panel kapanır ama verileriniz silinmez. Abone olduğunuzda kaldığınız yerden devam edersiniz."],
  ["Sözleşme süresi var mı, nasıl iptal ederim?", "Abonelik aylıktır, taahhüt yoktur. Panelin Abonelik sayfasından tek tuşla iptal edersiniz; ödenmiş dönemin sonuna kadar kullanmaya devam edersiniz."],
  ["Fatura kesiliyor mu?", "Evet, firmanız adına her ay fatura düzenlenir. Fiyatlara KDV dahil değildir."],
];

export function Faq({ items = FAQ }: { items?: [string, string][] }) {
  return <div className="faq">{items.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div>;
}

import { SECTOR_IDS, SECTORS } from "@/lib/sectors";
import { DemoForm } from "./demo-form";

export function DemoSection({ id = "demo", title = "Demo isteyin, 30 dakikada kendi verinizle görelim" }: { id?: string; title?: string }) {
  const sectors = SECTOR_IDS.map((s) => ({ id: s, label: SECTORS[s].label }));
  return (
    <section className="sec alt" id={id}><div className="wrap demogrid">
      <div>
        <h2>{title}</h2>
        <p className="intro" style={{ marginBottom: 20 }}>Formu bırakın, bir iş günü içinde arayalım. Görüşmede panelin sizin sektörünüzde nasıl göründüğünü gösterir, ERP'nize bağlantının nasıl kurulacağını konuşuruz.</p>
        <div className="feat" style={{ padding: 0, display: "block" }}>
          <ul>
            <li>Satış baskısı yok, görüşme ücretsiz</li>
            <li>Logo, Mikro veya Netsis kullanıyorsanız bağlantıyı birlikte planlarız</li>
            <li>İsterseniz aynı gün 14 günlük denemeyi açarız</li>
          </ul>
        </div>
      </div>
      <DemoForm sectors={sectors} />
    </div></section>
  );
}
