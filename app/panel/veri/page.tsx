import type { Metadata } from "next";
import { canImport, requireCtx } from "@/lib/auth";
import * as q from "@/lib/queries";
import { int } from "@/lib/format";
import { Card, Chip, Table } from "@/components/ui";
import { PageHead } from "@/components/header";
import { ImportForm } from "./form";

export const metadata: Metadata = { title: "Veri kaynakları" };

const ROLE = { owner: "Sahip", manager: "Yönetici", viewer: "İzleyici" } as const;
const SOURCES = [
  { name: "Logo", text: "Tiger, Go3, j-Platform. Satış faturaları, cari hesaplar, stok ve çek/senet." },
  { name: "Mikro", text: "Fly ve Jump. Satış, cari, stok ve kasa/banka modülleri." },
  { name: "Netsis", text: "Logo Netsis 3 Standard ve Enterprise. Satış, finans, stok." },
  { name: "Banka hesapları", text: "Hesap hareketleri ve bakiyeler, ekstre yükleme veya açık bankacılık ile." },
];

export default async function Data() {
  const ctx = await requireCtx();
  const [history, people] = await Promise.all([q.importHistory(ctx.tenant.id), q.members(ctx.tenant.id)]);
  return (
    <>
      <PageHead title="Veri kaynakları" sub="Dosya yükleme, ERP bağlantıları ve kullanıcılar" />
      <div className="r11">
        <Card title="Satış verisi yükle" note="Zorunlu sütunlar: tarih, kanal (Zincir market, Yerel market, HoReCa), tutar. İsteğe bağlı: müşteri, ürün, maliyet. Dosyadaki günlerin eski kayıtları yenileriyle değiştirilir.">
          <ImportForm allowed={canImport(ctx.role)} />
          <h2 style={{ marginTop: 22 }}>Son yüklemeler</h2>
          <Table stack cols={[{ head: "Dosya" }, { head: "Kullanıcı" }, { head: "Satır", num: true }, { head: "Gün", num: true }, { head: "Tarih" }]}
            rows={history.map((h) => [h.fileName, h.user ?? "—", int(h.rows), int(h.days), h.createdAt.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "short", timeStyle: "short" })])} />
        </Card>
        <Card title="ERP bağlantıları" note="Otomatik eşitleme geliştirme aşamasında. Şimdilik ERP'den alınan Excel raporu yukarıdan yüklenebilir.">
          <div className="ints">
            {SOURCES.map((x) => (
              <div className="int" key={x.name}>
                <h3>{x.name}</h3>
                <p>{x.text}</p>
                {ctx.tenant.erp === x.name ? <Chip kind="ok">Firmanızın ERP'si</Chip> : <Chip kind="warn">Yakında</Chip>}
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card title="Bu firmanın kullanıcıları" note="Her kullanıcı yalnızca üyesi olduğu firmaların verisini görür.">
        <Table stack cols={[{ head: "Ad" }, { head: "E-posta" }, { head: "Rol" }]} rows={people.map((p) => [p.name, p.email, ROLE[p.role]])} />
      </Card>
    </>
  );
}
