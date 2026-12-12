import Link from "next/link";
import Image from "next/image";
import { plans, trialDays } from "@/lib/plans";
import { SECTOR_IDS, SECTORS } from "@/lib/sectors";
import { CtaBand, DemoSection, Faq, Icon } from "./parts";

export const dynamic = "force-dynamic";

const MODULES = [
  ["pulse", "Günün özeti", "Dünkü ciro, tahsilat, nakit, kritik stok ve hedefe uzaklık. Patronun sabah ilk baktığı ekran."],
  ["bars", "Satış", "Kanal, müşteri, ürün ve plasiyer bazında satış ve kârlılık. Düşen müşteriyi kaybetmeden görün."],
  ["card", "Finans", "13 haftalık nakit tahmini, alacak yaşlandırma, çek ve senet portföyü, müşteri kredi limitleri."],
  ["box", "Stok", "Son kullanma tarihi yaklaşan partiler, fire, yavaş dönen ürünler ve stok gün sayısı."],
  ["trend", "Piyasa", "Günlük TCMB kurları, tedarikçi alış fiyatları ve sahadan girilen rakip raf fiyatları."],
  ["target", "Hedefler", "Plasiyer ve kanal hedefleri, gerçekleşme ve ay sonu tahmini. Ekip kendi durumunu görür."],
] as const;

export default function Home() {
  const p = plans();
  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <span className="eyebrow">Distribütörler ve toptancılar için</span>
            <h1>Dünkü ciro, nakit, stok ve hedef: her sabah tek ekranda</h1>
            <p className="lead">Pusula, ERP'nizdeki veriyi yöneticinin her sabah bakacağı tek bir panele çevirir. Logo, Mikro ve Netsis ile çalışır, Excel ile aynı gün başlarsınız.</p>
            <div className="ctas"><Link className="btn pri lg" href="/kayit">{trialDays()} gün ücretsiz deneyin</Link><Link className="btn ghost-d lg" href="#demo">Demo isteyin</Link></div>
            <small>Kart bilgisi gerekmez. Sektörünüze uygun örnek verilerle hemen gezinebilirsiniz.</small>
          </div>
          <div className="frame"><div className="dots"><i /><i /><i /></div><Image src="/site/ozet.jpg" alt="Pusula Günün özeti ekranı: dünkü ciro, tahsilat, nakit ve hedef kartları" width={1440} height={900} priority sizes="(max-width: 1200px) 100vw, 1160px" /></div>
        </div>
      </section>

      <div className="logos wrap"><span>Bağlandığı sistemler:</span><b>Logo</b><b>Mikro</b><b>Netsis</b><b>Excel / CSV</b><b>TCMB kurları</b></div>

      <section className="sec" id="ozellikler"><div className="wrap">
        <h2>Raporu beklemeyin, rakamlar sabah hazır olsun</h2>
        <p className="intro">Muhasebeden Excel istemek, ERP'de beş ayrı rapor açmak yok. Pusula gece verinizi çeker, sabah her yönetici kendi ekranını açar.</p>
        <div className="grid3">{MODULES.map(([ic, h, t]) => <div className="tile" key={h}><Icon name={ic} /><h3>{h}</h3><p>{t}</p></div>)}</div>
      </div></section>

      <section className="sec alt"><div className="wrap">
        <div className="feat">
          <div className="ftext"><span className="eyebrow" style={{ color: "var(--acc)" }}>Satış</span><h3>Hangi müşteri düşüyor, hangi ürün kâr bırakıyor?</h3><p>Satışı kanal, müşteri, ürün ve plasiyer kırılımında görün. Geçen aya göre düşen müşteriler kendiliğinden öne çıkar.</p>
            <ul><li>Brüt kâr ve marj ürün bazında</li><li>Plasiyer ve bölge karşılaştırması</li><li>Sektörünüzün kanal adlarıyla (zincir, yerel, HoReCa, eczane, usta...)</li></ul></div>
          <div className="shot"><Image src="/site/satis.jpg" alt="Satış ekranı" width={1440} height={900} sizes="(max-width: 860px) 100vw, 680px" /></div>
        </div>
        <div className="feat rev">
          <div className="ftext"><span className="eyebrow" style={{ color: "var(--acc)" }}>Finans</span><h3>Nakit ne zaman sıkışacak, önceden bilin</h3><p>Vadesi gelen alacak, çek, senet ve ödemeleri haftalara yayarak 13 haftalık nakit tahmini çıkarır. Limitini aşan müşteriyi sevkiyattan önce görürsünüz.</p>
            <ul><li>Alacak yaşlandırma: 0-30, 31-60, 61-90, 90+ gün</li><li>Çek ve senet portföyü, vade takvimi</li><li>Müşteri kredi limiti ve risk uyarısı</li></ul></div>
          <div className="shot"><Image src="/site/finans.jpg" alt="Finans ekranı: çek ve senet portföyü" width={1440} height={900} sizes="(max-width: 860px) 100vw, 680px" /></div>
        </div>
        <div className="feat">
          <div className="ftext"><span className="eyebrow" style={{ color: "var(--acc)" }}>Piyasa</span><h3>Kur, alış fiyatı ve rakip fiyatı aynı yerde</h3><p>TCMB kurları her gün kendiliğinden gelir. Tedarikçi alış fiyatları faturalardan çıkarılır, rakip raf fiyatlarını saha ekibiniz telefondan girer.</p>
            <ul><li>Kur değişiminin maliyetinize etkisi</li><li>Rakip fiyatı ile kendi fiyatınızın farkı</li><li>Excel ile toplu rakip fiyatı yükleme</li></ul></div>
          <div className="shot"><Image src="/site/piyasa.jpg" alt="Piyasa ekranı: kurlar ve rakip fiyatları" width={1440} height={900} sizes="(max-width: 860px) 100vw, 680px" /></div>
        </div>
        <div className="feat rev">
          <div className="ftext"><span className="eyebrow" style={{ color: "var(--acc)" }}>Stok</span><h3>Miadı yaklaşan ürünü zamanında satın</h3><p>Son kullanma tarihi yaklaşan partileri gün sayısıyla listeler ve ne yapılacağını önerir. Fire ve yavaş dönen stok ayrı ayrı izlenir.</p>
            <ul><li>SKT ve miat takibi parti bazında</li><li>Fire nedenleri ve tutarı</li><li>Stok gün sayısı ve kritik stok uyarısı</li></ul></div>
          <div className="shot"><Image src="/site/stok.jpg" alt="Stok ekranı: miadı yaklaşan partiler" width={1440} height={900} sizes="(max-width: 860px) 100vw, 680px" /></div>
        </div>
      </div></section>

      <section className="sec"><div className="wrap split">
        <div>
          <span className="eyebrow" style={{ color: "var(--acc)" }}>Mobil</span>
          <h2>Ofiste değilken de rakamlar cebinizde</h2>
          <p className="intro">Panel telefonda da tam çalışır; Android ve iOS uygulaması da var. Patron sabah kahvesinde özeti görür, saha ekibi rakip fiyatını marketin rafından girer.</p>
          <div className="stats">
            <div><b>10</b><span>sektöre hazır ekran</span></div>
            <div><b>4 rol</b><span>patron, yönetici, izleyici, saha</span></div>
            <div><b>Çok firma</b><span>tek girişle tüm şirketleriniz</span></div>
          </div>
        </div>
        <div className="phone"><Image src="/site/mobil.jpg" alt="Pusula'nın telefondaki görünümü" width={780} height={1688} sizes="300px" /></div>
      </div></section>

      <section className="sec alt"><div className="wrap">
        <h2>Sektörünüzün diliyle konuşur</h2>
        <p className="intro">Firma açarken sektörünüzü seçersiniz. Kanal adları, takip edilen modüller ve örnek veriler ona göre gelir.</p>
        <div className="chips">{SECTOR_IDS.map((s) => <Link key={s} className="chip-l" href={`/sektorler#${s}`}>{SECTORS[s].label}</Link>)}</div>
        <p style={{ marginTop: 20 }}><Link href="/sektorler" style={{ fontWeight: 700 }}>Sektörlere göre neler değişiyor →</Link></p>
      </div></section>

      <section className="sec"><div className="wrap">
        <h2>Firmanızın büyüklüğüne göre aylık abonelik</h2>
        <p className="intro">Taahhüt yok, istediğiniz ay iptal edersiniz. {trialDays()} gün ücretsiz deneyin.</p>
        <div className="prices">{p.map((x) => (
          <div className={`price${x.id === "profesyonel" ? " pop" : ""}`} key={x.id}>
            {x.id === "profesyonel" && <span className="tag">En çok tercih edilen</span>}
            <h3>{x.name}</h3>
            <div className="amt">{x.price.toLocaleString("tr-TR")} ₺{x.id === "kurumsal" && "+"} <small>/ ay</small></div>
            <ul>{x.features.map((f) => <li key={f}>{f}</li>)}</ul>
          </div>
        ))}</div>
        <p className="note-s">Fiyatlara KDV dahil değildir. <Link href="/fiyatlar">Plan ayrıntıları ve sık sorulanlar</Link></p>
      </div></section>

      <DemoSection />
      <section className="sec" id="sss"><div className="wrap">
        <h2>Sık sorulan sorular</h2>
        <p className="intro">Aklınızdaki soru burada yoksa demo formuna yazın.</p>
        <Faq />
      </div></section>

      <CtaBand />
    </>
  );
}
