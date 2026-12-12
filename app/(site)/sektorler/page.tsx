import type { Metadata } from "next";
import Link from "next/link";
import { SECTOR_IDS, SECTORS, channelsFor, channelWord } from "@/lib/sectors";
import { CtaBand } from "../parts";

export const metadata: Metadata = { title: "Sektörler", description: "Gıdadan ilaç deposuna, yapı malzemesinden oto yedek parçaya: Pusula on dağıtım sektörüne göre ayarlanmış ekranlarla gelir." };

export default function Sectors() {
  return (
    <>
      <section className="page-h"><div className="wrap">
        <span className="eyebrow" style={{ color: "var(--acc)" }}>Sektörler</span>
        <h1>Her dağıtım işi aynı değil, paneliniz de aynı olmasın</h1>
        <p>Firma açarken sektörünüzü seçersiniz. Satış kanallarının adı, öne çıkan modüller, son kullanma tarihi uyarıları ve örnek veriler sektörünüze göre gelir. Sonradan Firma ayarlarından değiştirebilirsiniz.</p>
      </div></section>
      <section className="sec" style={{ paddingTop: 24 }}><div className="wrap grid3">
        {SECTOR_IDS.map((id) => {
          const s = SECTORS[id];
          const m = [s.modules.skt && s.sktLabel + " takibi", s.modules.cek && "Çek ve senet portföyü öne çıkar", s.modules.alacak ? `${s.party.one} alacakları ve kredi limitleri` : "Şube bazında satış ve stok", `Rakip fiyatı: ${s.point.toLocaleLowerCase("tr-TR")} bazında`].filter(Boolean) as string[];
          return (
            <article className="tile sector" id={id} key={id} style={{ scrollMarginTop: 80 }}>
              <h3 style={{ margin: 0 }}>{s.label}</h3>
              <p>{s.desc}</p>
              <div><div className="kl" style={{ fontSize: 13, color: "var(--mute)", marginBottom: 6 }}>{channelWord(s)}</div><div className="kan">{channelsFor(s).map((c) => <span key={c.id}>{c.label}</span>)}</div></div>
              <ul>{m.map((x) => <li key={x}>{x}</li>)}</ul>
            </article>
          );
        })}
      </div>
      <div className="wrap"><p className="note-s">Sektörünüz listede yok mu? <Link href="/demo">Bize yazın</Link>, size en yakın şablonla başlatalım.</p></div>
      </section>
      <CtaBand />
    </>
  );
}
