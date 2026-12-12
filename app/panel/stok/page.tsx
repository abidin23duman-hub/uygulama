import type { Metadata } from "next";
import { requireCtx } from "@/lib/auth";
import * as q from "@/lib/queries";
import { addDays, daysBetween, fmtDay, todayTR } from "@/lib/dates";
import { int, tlc } from "@/lib/format";
import { sectorOf } from "@/lib/sectors";
import { Card, Chip, Kpi, Table } from "@/components/ui";
import { PageHead } from "@/components/header";

export const metadata: Metadata = { title: "Stok" };

export default async function Stock() {
  const { tenant } = await requireCtx();
  const sec = sectorOf(tenant.sector);
  const tid = tenant.id, today = todayTR(), ref = addDays(today, -1);
  const [lots, s30, prods] = await Promise.all([q.stockLots(tid), q.salesSummary(tid, addDays(ref, -29), ref), q.productTotals(tid, addDays(ref, -29), ref)]);
  const all = lots.map((l) => ({ ...l, left: daysBetween(today, l.expiry) }));
  const value = all.reduce((a, l) => a + l.value, 0);
  const cogsDaily = (s30.total / 30) * (1 - (s30.margin ?? 0.15));
  const near = all.filter((l) => l.left <= 30);
  const expired = all.filter((l) => l.left < 0);
  const byProduct = new Map<string, number>();
  for (const l of all) byProduct.set(l.product, (byProduct.get(l.product) ?? 0) + l.value);
  // Ürün bazında stok günü: stok değeri / günlük satılan malın maliyeti
  const dailyCost = new Map(prods.map((p) => [p.name, (p.revenue * (1 - p.margin)) / 30]));
  const perProduct = [...byProduct.entries()].map(([name, v]) => { const dc = dailyCost.get(name) ?? 0; return { name, v, days: dc > 0 ? v / dc : null }; }).sort((a, b) => b.v - a.v);
  const slow = perProduct.filter((p) => p.days == null || p.days > 60);
  const skt = sec.modules.skt, label = sec.sktLabel;

  return (
    <>
      <PageHead title="Stok" sub={skt ? `Stok değeri ve ${label.toLocaleLowerCase("tr-TR")} takibi` : "Stok değeri ve stok devir hızı"} />
      <div className="kpis">
        <Kpi label="Stok değeri" value={tlc(value)} sub="Maliyet fiyatıyla" />
        <Kpi label="Stok günü" value={cogsDaily ? `${int(value / cogsDaily)} gün` : "—"} sub="Satılan malın maliyetine göre" />
        {skt ? <>
          <Kpi label={`${sec.id === "ilac" ? "Miat" : "SKT"} ≤ 30 gün`} value={tlc(near.reduce((a, l) => a + l.value, 0))} sub={`${near.length} parti`} />
          <Kpi label="Tarihi geçmiş" value={tlc(expired.reduce((a, l) => a + l.value, 0))} sub={`${expired.length} parti, imha veya iade`} />
        </> : <>
          <Kpi label="Yavaş dönen stok" value={tlc(slow.reduce((a, p) => a + p.v, 0))} sub={`${slow.length} üründe 60 günden fazla`} />
          <Kpi label="Ürün sayısı" value={int(perProduct.length)} sub="Stokta bulunan" />
        </>}
      </div>
      <div className="r2">
        {skt ? (
          <Card title={`${label} 30 günden az kalan partiler`}>
            <Table stack cols={[{ head: "Ürün" }, { head: "Parti" }, { head: sec.id === "ilac" ? "Miat" : "SKT" }, { head: "Kalan", num: true }, { head: "Adet", num: true }, { head: "Değer", num: true }, { head: "Öneri" }]}
              rows={near.map((l) => [l.product, l.lot, fmtDay(l.expiry), <Chip key="c" kind={l.left <= 10 ? "bad" : "warn"}>{l.left < 0 ? "Geçti" : `${l.left} gün`}</Chip>, int(l.qty), tlc(l.value), l.left < 0 ? "İmha veya iade" : l.left <= 10 ? sec.sktAdvice[0] : sec.sktAdvice[1]])} />
          </Card>
        ) : (
          <Card title="Yavaş dönen ürünler" note="Mevcut stok, son 30 günün satış hızıyla kaç günde biter. 60 günü geçenler sermaye bağlar.">
            <Table stack cols={[{ head: "Ürün" }, { head: "Stok değeri", num: true }, { head: "Stok günü", num: true }, { head: "Öneri" }]}
              rows={slow.map((p) => [p.name, tlc(p.v), p.days == null ? "Satış yok" : <Chip key="c" kind={p.days > 120 ? "bad" : "warn"}>{int(p.days)} gün</Chip>, p.days == null || p.days > 120 ? "Kampanya veya tedarikçiye iade" : "Siparişi azaltın"])} />
          </Card>
        )}
        <Card title="Ürün bazında stok değeri">
          <Table cols={[{ head: "Ürün" }, { head: "Değer", num: true }, { head: "Gün", num: true }]} rows={perProduct.map((p) => [p.name, tlc(p.v), p.days == null ? "—" : int(p.days)])} />
        </Card>
      </div>
    </>
  );
}
