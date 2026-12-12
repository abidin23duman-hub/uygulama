import type { Metadata } from "next";
import Link from "next/link";
import { CtaBand, Icon } from "../parts";

export const metadata: Metadata = { title: "Entegrasyonlar", description: "Logo, Mikro ve Netsis veritabanınızdan salt okunur bağlantı, Excel/CSV ile hızlı başlangıç ve günlük TCMB kurları." };

const ERPS = [
  ["Logo", "Logo veritabanını kullanan firmalar için. Satış faturaları, cari hareketler, çek ve senetler, stok ve alış faturaları okunur."],
  ["Mikro", "Mikro kullanan firmalar için. Fatura, cari, stok ve çek-senet hareketleri gece otomatik aktarılır."],
  ["Netsis", "Netsis kullanan firmalar için. Satış, tahsilat, stok ve alış verisi aynı bağlayıcıyla gelir."],
  ["Excel / CSV", "ERP bağlantısı beklemeden aynı gün başlayın. Satış, cari, stok ve rakip fiyat şablonlarını indirip yükleyin."],
] as const;

export default function Integrations() {
  return (
    <>
      <section className="page-h"><div className="wrap">
        <span className="eyebrow" style={{ color: "var(--acc)" }}>Entegrasyonlar</span>
        <h1>ERP'nizi değiştirmeden, üzerine kurulur</h1>
        <p>Faturayı ve muhasebeyi ERP'nizde kesmeye devam edersiniz. Pusula'nın bağlayıcısı veritabanınızdan yalnızca okuma yapar, veriyi şifreli bağlantıyla panele gönderir.</p>
      </div></section>

      <section className="sec" style={{ paddingTop: 24 }}><div className="wrap grid3">
        {ERPS.map(([n, t]) => <div className="tile" key={n}><h3 style={{ marginTop: 0, fontSize: 22 }}>{n}</h3><p>{t}</p></div>)}
      </div></section>

      <section className="sec alt"><div className="wrap">
        <h2>Bağlantı üç adımda kurulur</h2>
        <p className="intro">Çoğu firmada yarım günlük iş. Kurulumu isterseniz uzaktan bağlanıp biz yaparız.</p>
        <div className="steps">
          <div className="tile"><h3>Bağlantı anahtarı oluşturun</h3><p>Panelde Veri kaynakları sayfasından ERP'nizi seçip bağlantı anahtarı alırsınız.</p></div>
          <div className="tile"><h3>Bağlayıcıyı kurun</h3><p>ERP sunucunuza ya da aynı ağdaki bir bilgisayara küçük bağlayıcı programı kurulur, salt okunur bir veritabanı kullanıcısı tanımlanır.</p></div>
          <div className="tile"><h3>Sabah rakamlar hazır</h3><p>Bağlayıcı verinizi düzenli aralıklarla, örneğin saatte bir aktarır. Son aktarım zamanı panelde görünür.</p></div>
        </div>
      </div></section>

      <section className="sec"><div className="wrap grid3">
        <div className="tile"><Icon name="shield" /><h3>Salt okunur</h3><p>Bağlayıcı ERP'nize hiçbir kayıt yazmaz, değiştirmez, silmez. Yalnızca raporlama için gereken tabloları okur.</p></div>
        <div className="tile"><Icon name="plug" /><h3>Dışarıya port açmadan</h3><p>Bağlantıyı bağlayıcı başlatır. Sunucunuzu internete açmanız ya da VPN kurmanız gerekmez.</p></div>
        <div className="tile"><Icon name="trend" /><h3>TCMB kurları</h3><p>Döviz kurları her iş günü Merkez Bankası'ndan kendiliğinden gelir; dövizli alışlarınızın maliyeti güncel kurla görünür.</p></div>
      </div>
      <div className="wrap"><p className="note-s">Farklı bir ERP mi kullanıyorsunuz? <Link href="/demo">Demo formunda belirtin</Link>; Excel aktarımıyla başlayıp bağlantıyı birlikte planlarız.</p></div>
      </section>
      <CtaBand />
    </>
  );
}
