import Link from "next/link";
import { legal } from "@/lib/legal";

/** Girişsiz yasal sayfaların ortak çerçevesi. */
export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  const l = legal();
  return (
    <div className="legal">
      <article>
        <p className="hint"><Link href="/giris">← Pusula</Link></p>
        <h1>{title}</h1>
        <p className="hint">Son güncelleme: {l.updated}</p>
        {!l.approved && <p className="banner warn" role="note">Taslak metin: hukuki inceleme tamamlanmadan yayına alınmamalıdır. Köşeli parantezli alanlar şirket bilgileriyle doldurulmalıdır.</p>}
        {children}
        <hr />
        <p className="hint"><Link href="/gizlilik">Gizlilik politikası ve KVKK aydınlatma metni</Link> · <Link href="/kosullar">Kullanım koşulları</Link> · <Link href="/veri-isleme">Veri işleme sözleşmesi</Link> · <Link href="/hesap-silme">Hesap ve veri silme</Link></p>
      </article>
    </div>
  );
}
