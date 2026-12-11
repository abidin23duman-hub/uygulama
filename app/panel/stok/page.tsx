import type { Metadata } from "next";
import { requireCtx } from "@/lib/auth";
import * as q from "@/lib/queries";
import { addDays, daysBetween, fmtDay, todayTR } from "@/lib/dates";
import { int, tlc } from "@/lib/format";
import { Card, Chip, Kpi, Table } from "@/components/ui";
import { PageHead } from "@/components/header";

export const metadata: Metadata = { title: "Stok" };

export default async function Stock() {
  const { tenant } = await requireCtx();
  const tid = tenant.id, today = todayTR(), ref = addDays(today, -1);
  const [lots, s30] = await Promise.all([q.stockLots(tid), q.salesSummary(tid, addDays(ref, -29), ref)]);
  const all = lots.map((l) => ({ ...l, left: daysBetween(today, l.expiry) }));
  const value = all.reduce((a, l) => a + l.value, 0);
  const cogsDaily = (s30.total / 30) * (1 - (s30.margin ?? 0.15));
  const near = all.filter((l) => l.left <= 30);
  const expired = all.filter((l) => l.left < 0);
  const byProduct = new Map<string, number>();
  for (const l of all) byProduct.set(l.product, (byProduct.get(l.product) ?? 0) + l.value);

  return (
    <>
      <PageHead title="Stok" sub="Stok değeri ve son kullanma tarihleri" />
      <div className="kpis">
        <Kpi label="Stok değeri" value={tlc(value)} sub="Maliyet fiyatıyla" />
        <Kpi label="Stok günü" value={cogsDaily ? `${int(value / cogsDaily)} gün` : "—"} sub="Satılan malın maliyetine göre" />
        <Kpi label="SKT ≤ 30 gün" value={tlc(near.reduce((a, l) => a + l.value, 0))} sub={`${near.length} parti`} />
        <Kpi label="Tarihi geçmiş" value={tlc(expired.reduce((a, l) => a + l.value, 0))} sub={`${expired.length} parti, imha veya iade`} />
      </div>
      <div className="r2">
        <Card title="Son kullanma tarihi 30 günden az kalan partiler">
          <Table stack cols={[{ head: "Ürün" }, { head: "Parti" }, { head: "SKT" }, { head: "Kalan", num: true }, { head: "Adet", num: true }, { head: "Değer", num: true }, { head: "Öneri" }]}
            rows={near.map((l) => [l.product, l.lot, fmtDay(l.expiry), <Chip key="c" kind={l.left <= 10 ? "bad" : "warn"}>{l.left < 0 ? "Geçti" : `${l.left} gün`}</Chip>, int(l.qty), tlc(l.value), l.left < 0 ? "İmha veya iade" : l.left <= 10 ? "İndirimli HoReCa satışı" : "Saha ekibine öncelik"])} />
        </Card>
        <Card title="Ürün bazında stok değeri">
          <Table cols={[{ head: "Ürün" }, { head: "Değer", num: true }]} rows={[...byProduct.entries()].sort((a, b) => b[1] - a[1]).map(([n, v]) => [n, tlc(v)])} />
        </Card>
      </div>
    </>
  );
}
