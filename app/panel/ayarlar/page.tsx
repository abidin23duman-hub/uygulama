import type { Metadata } from "next";
import { requireCtx } from "@/lib/auth";
import { channelsFor, channelWord, sectorOf } from "@/lib/sectors";
import { Card } from "@/components/ui";
import { PageHead } from "@/components/header";
import { demoData } from "./actions";
import { DeleteFirmForm, FirmForm, NewFirmForm } from "./forms";

export const metadata: Metadata = { title: "Firma ayarları" };

export default async function Settings() {
  const ctx = await requireCtx({ allowLocked: true });
  const sec = sectorOf(ctx.tenant.sector), owner = ctx.role === "owner";
  const mods = [
    sec.modules.skt && `${sec.sktLabel} takibi`,
    sec.modules.cek && "Çek ve senet portföyü öne çıkar",
    sec.id === "market" && "Şube kırılımı",
    !sec.modules.alacak && "Müşteri alacakları gizlenir",
    !sec.modules.skt && "Yavaş dönen stok takibi",
  ].filter(Boolean) as string[];
  return (
    <>
      <PageHead title="Firma ayarları" sub={`${ctx.tenant.name}, ${sec.label}`} />
      <div className="r2">
        <Card title="Firma ve sektör" note={owner ? "Sektör kanal adlarını, ekran başlıklarını ve öne çıkan modülleri belirler. Gerçek verileriniz değişmez; örnek veriler yeni sektöre göre yenilenir." : "Yalnızca firma sahibi değiştirebilir."}>
          <FirmForm firm={ctx.tenant.name} city={ctx.tenant.city ?? ""} sector={sec.id} owner={owner} />
        </Card>
        <Card title={`${sec.label} için ayarlar`}>
          <h2 style={{ marginTop: 14 }}>{channelWord(sec)} adları</h2>
          <ul className="hint" style={{ margin: "6px 0 0", paddingLeft: 18 }}>{channelsFor(sec).map((c) => <li key={c.id}>{c.label}</li>)}</ul>
          <h2 style={{ marginTop: 18 }}>Öne çıkan modüller</h2>
          <ul className="hint" style={{ margin: "6px 0 0", paddingLeft: 18 }}>{mods.map((m) => <li key={m}>{m}</li>)}</ul>
          <h2 style={{ marginTop: 18 }}>Örnek veriler</h2>
          {ctx.tenant.demoData ? <>
            <p className="note">Bu firmada sektöre uygun örnek veriler var. Kendi verinizi yüklemeden veya ERP bağlantısını kurmadan önce silin.</p>
            {owner && <form action={demoData}><input type="hidden" name="op" value="sil" /><button className="ghost" type="submit" id="demo-sil">Örnek verileri sil</button></form>}
          </> : <>
            <p className="note">Firmada örnek veri yok. Henüz hiç veri yüklenmediyse panelin nasıl görüneceğini görmek için örnek veri yükleyebilirsiniz.</p>
            {owner && <form action={demoData}><input type="hidden" name="op" value="yukle" /><button className="ghost" type="submit" id="demo-yukle">Örnek verileri yükle</button></form>}
          </>}
        </Card>
      </div>
      <Card title="Yeni firma ekle" note="Birden çok şirketiniz veya şubeniz ayrı firma olarak yönetiliyorsa. Yeni firmanın sahibi siz olursunuz; üstteki firma seçicisinden geçiş yaparsınız.">
        <NewFirmForm />
      </Card>
      {owner && (
        <Card title="Verilerimi indir" className="mt" note="Firmanın kayıtlarını Excel dosyası olarak indirir. Dosyada kişisel ve ticari veriler bulunur; güvenli yerde saklayın.">
          <a href="/panel/ayarlar/disa-aktar" download id="disa-aktar">Excel olarak indir</a>
        </Card>
      )}
      {owner && (
        <Card title="Firmayı sil" className="mt" note="Firma ve tüm verileri (satışlar, müşteriler, stok, finans, piyasa kayıtları, ERP bağlantıları, davetler ve kullanıcı üyelikleri) kalıcı olarak silinir; varsa abonelik iptal edilir. Bu işlem geri alınamaz. Kullanıcı hesapları silinmez, yalnızca bu firmadan çıkarılır.">
          <DeleteFirmForm name={ctx.tenant.name} />
        </Card>
      )}
    </>
  );
}
