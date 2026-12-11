import type { Metadata } from "next";
import { canImport, requireCtx } from "@/lib/auth";
import * as q from "@/lib/queries";
import { int } from "@/lib/format";
import { Card, Chip, Table } from "@/components/ui";
import { PageHead } from "@/components/header";
import { headers } from "next/headers";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { ImportForm } from "./form";
import { ConnectorItem, NewConnector, type ConnectorRow } from "./connectors";

export const metadata: Metadata = { title: "Veri kaynakları" };

const ROLE = { owner: "Sahip", manager: "Yönetici", viewer: "İzleyici" } as const;
const when = (d: Date | null) => (d ? d.toLocaleString("tr-TR", { timeZone: "Europe/Istanbul", dateStyle: "short", timeStyle: "short" }) : null);
const ENTITY: Record<string, string> = { products: "Stok kartları", customers: "Cari kartlar ve bakiyeler", sales: "Satışlar", cash_accounts: "Kasa ve banka",
  "ajan:sql-baglanti": "Bağlayıcı: SQL bağlantısı", "ajan:urunler": "Bağlayıcı: stok kartı sorgusu", "ajan:cariler": "Bağlayıcı: cari sorgusu", "ajan:satislar": "Bağlayıcı: satış sorgusu" };

export default async function Data() {
  const ctx = await requireCtx();
  const tid = ctx.tenant.id;
  const [history, people, conns, runs] = await Promise.all([
    q.importHistory(tid), q.members(tid),
    db.select().from(schema.connectors).where(eq(schema.connectors.tenantId, tid)).orderBy(schema.connectors.createdAt),
    db.select().from(schema.syncRuns).where(eq(schema.syncRuns.tenantId, tid)).orderBy(desc(schema.syncRuns.createdAt)).limit(12),
  ]);
  const h = await headers();
  const apiUrl = process.env.PUBLIC_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
  const rows: ConnectorRow[] = conns.map((c) => ({ id: c.id, erp: c.erp, name: c.name, keyPrefix: c.keyPrefix, settings: c.settings, lastSeen: when(c.lastSeenAt), lastSync: when(c.lastSyncAt), lastError: c.lastError }));
  const canEdit = canImport(ctx.role);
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
        <Card title="ERP bağlantıları" note="Pusula Bağlayıcı, ERP veritabanınızın bulunduğu sunucuya kurulur, verileri salt okunur sorgularla okur ve şifreli bağlantıyla buraya gönderir. Sunucunuza dışarıdan erişim açmanız gerekmez.">
          <div className="ints" style={{ marginBottom: 14 }}>
            {rows.map((c) => <ConnectorItem key={c.id} c={c} apiUrl={apiUrl} canEdit={canEdit} />)}
            {!rows.length && <p className="hint">Henüz bağlantı yok.</p>}
          </div>
          {canEdit ? <><h2>Yeni bağlantı</h2><NewConnector apiUrl={apiUrl} /></> : <p className="hint">Bağlantı eklemek yöneticilere açık.</p>}
          <h2 style={{ marginTop: 22 }}>Son eşitlemeler</h2>
          <Table stack cols={[{ head: "Zaman" }, { head: "Veri" }, { head: "Satır", num: true }, { head: "Durum" }]}
            rows={runs.map((r) => [when(r.createdAt), ENTITY[r.entity] ?? r.entity.replace("ajan:", "Bağlayıcı: "), int(r.rows), r.ok ? <Chip key="o" kind="ok">Başarılı</Chip> : <span key="e" title={r.message ?? ""}><Chip kind="bad">Hata</Chip> <span className="hint">{r.message}</span></span>])} />
        </Card>
      </div>
      <Card title="Bu firmanın kullanıcıları" note="Her kullanıcı yalnızca üyesi olduğu firmaların verisini görür.">
        <Table stack cols={[{ head: "Ad" }, { head: "E-posta" }, { head: "Rol" }]} rows={people.map((p) => [p.name, p.email, ROLE[p.role]])} />
      </Card>
    </>
  );
}
