import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { isApp } from "@/lib/auth";
import { legal } from "@/lib/legal";
import { Logo } from "./parts";
import "./site.css";
import { publicUrl } from "@/lib/public-url";

export const metadata: Metadata = {
  metadataBase: new URL(publicUrl() ?? "https://pusula.example.com"),
  title: { default: "Pusula: distribütörler için günlük yönetim paneli", template: "%s · Pusula" },
  description: "Dünkü ciro, nakit, alacak, stok ve hedefler her sabah tek ekranda. Logo, Mikro ve Netsis ile çalışır. 14 gün ücretsiz deneyin.",
  openGraph: { type: "website", locale: "tr_TR", siteName: "Pusula", images: [{ url: "/site/ozet.jpg", width: 1440, height: 900 }] },
};

const LINKS = [["/#ozellikler", "Özellikler"], ["/sektorler", "Sektörler"], ["/entegrasyonlar", "Entegrasyonlar"], ["/fiyatlar", "Fiyatlar"], ["/fiyatlar#sss", "SSS"]];

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  // Mağaza uygulamasında tanıtım ve fiyat sayfaları gösterilmez
  if (await isApp()) redirect("/panel");
  const l = legal();
  return (
    <div className="site">
      <header className="shead">
        <div className="wrap">
          <Link href="/" className="slogo" aria-label="Pusula ana sayfa"><Logo />Pusula</Link>
          <nav className="snav" aria-label="Site">{LINKS.map(([h, t]) => <Link key={h} href={h}>{t}</Link>)}</nav>
          <details className="smenu">
            <summary aria-label="Menü"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg></summary>
            <div className="mpanel">{LINKS.map(([h, t]) => <Link key={h} href={h}>{t}</Link>)}<Link href="/giris">Giriş yap</Link></div>
          </details>
          <div className="sacts">
            <Link className="btn sec hide-m" href="/giris">Giriş</Link>
            <Link className="btn pri" href="/demo">Demo iste</Link>
          </div>
        </div>
      </header>
      <main>{children}</main>
      <footer className="sfoot">
        <div className="wrap">
          <div className="cols">
            <div><Link href="/" className="slogo" style={{ color: "#fff" }}><Logo light />Pusula</Link><p style={{ maxWidth: "36ch" }}>Distribütörler ve toptancılar için günlük yönetim paneli. Logo, Mikro ve Netsis ile çalışır.</p></div>
            <div><h4>Ürün</h4><Link href="/#ozellikler">Özellikler</Link><Link href="/sektorler">Sektörler</Link><Link href="/entegrasyonlar">Entegrasyonlar</Link><Link href="/fiyatlar">Fiyatlar</Link></div>
            <div><h4>Başlayın</h4><Link href="/kayit">Ücretsiz deneyin</Link><Link href="/demo">Demo isteyin</Link><Link href="/giris">Giriş yapın</Link></div>
            <div><h4>Yasal</h4><Link href="/gizlilik">Gizlilik ve KVKK</Link><Link href="/kosullar">Kullanım koşulları</Link><Link href="/veri-isleme">Veri işleme sözleşmesi</Link><Link href="/hesap-silme">Hesap silme</Link><a href={`mailto:${l.email}`}>{l.email}</a></div>
          </div>
          <div className="copy">© {new Date().getFullYear()} {l.company}. Tüm hakları saklıdır.</div>
        </div>
      </footer>
    </div>
  );
}
