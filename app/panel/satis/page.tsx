import type { Metadata } from "next";
import { requireCtx } from "@/lib/auth";
import * as q from "@/lib/queries";
import { addDays, parseYmd, todayTR, weekday } from "@/lib/dates";
import { AYLAR, delta, pct, tlc } from "@/lib/format";
import { lastYear } from "@/lib/metrics";
import { channelsFor, channelWord, sectorOf } from "@/lib/sectors";
import { Bars, Card, Delta, Kpi, Legend, Table } from "@/components/ui";
import { ColumnChart } from "@/components/charts";
import { PageHead } from "@/components/header";

export const metadata: Metadata = { title: "Satış" };

export default async function Sales() {
  const { tenant } = await requireCtx();
  const sec = sectorOf(tenant.sector), CHANNELS = channelsFor(sec), kanal = channelWord(sec), sube = sec.id === "market";
  const tid = tenant.id, ref = addDays(todayTR(), -1), from30 = addDays(ref, -29);
  const [daily, s30, p30, ly30, prods, custs, custTotal, custPrev] = await Promise.all([
    q.dailyTotals(tid, addDays(ref, -44 - 364), ref),
    q.salesSummary(tid, from30, ref),
    q.salesSummary(tid, addDays(from30, -30), addDays(ref, -30)),
    q.salesSummary(tid, lastYear(from30), lastYear(ref)),
    q.productTotals(tid, from30, ref),
    q.customers(tid),
    q.customerTotals(tid, from30, ref),
    q.customerTotals(tid, addDays(from30, -30), addDays(ref, -30)),
  ]);
  const days = Array.from({ length: 45 }, (_, i) => addDays(ref, i - 44));
  const moves = [...prods].sort((a, b) => b.change - a.change);
  const movers = moves.length > 6 ? [...moves.slice(0, 3), ...moves.slice(-3)] : moves;
  const topCust = custs.map((c) => ({ ...c, v: custTotal.get(c.id) ?? 0 })).sort((a, b) => b.v - a.v).slice(0, sube ? 50 : 8);

  return (
    <>
      <PageHead title="Satış" sub={`Ciro, ${sube ? "mağaza tipleri" : "kanallar"}, ürünler ve ${sec.party.many.toLocaleLowerCase("tr-TR")}`} />
      <div className="kpis">
        <Kpi label="Ciro, son 30 gün" value={tlc(s30.total)} sub={p30.total ? <>Önceki 30 gün <Delta v={s30.total / p30.total - 1} /></> : null} />
        <Kpi label="Geçen yıla göre" value={ly30.total ? delta(s30.total / ly30.total - 1) : "—"} sub={`Geçen yıl ${tlc(ly30.total)}`} />
        <Kpi label="Günlük ortalama" value={tlc(s30.total / 30)} sub="Hafta sonu dahil" />
        <Kpi label="Brüt marj" value={s30.margin == null ? "—" : pct(s30.margin)} sub={s30.margin == null ? "Maliyet verisi yok" : `Brüt kâr ${tlc(s30.total * s30.margin)}`} />
      </div>
      <Card title="Günlük ciro, son 45 gün" note="Sütunlar bu yıl, çizgi geçen yılın aynı haftanın günü. Cumartesi ve pazar soluk." className="mb">
        <Legend items={[{ name: "Bu yıl", color: "var(--acc)" }, { name: "Geçen yıl", color: "var(--ly)" }]} />
        <ColumnChart label="Günlük ciro" fmt="tl"
          labels={days.map((d) => { const x = parseYmd(d); return `${x.getUTCDate()} ${AYLAR[x.getUTCMonth()].slice(0, 3)}`; })}
          values={days.map((d) => daily.get(d) ?? 0)} line={days.map((d) => daily.get(lastYear(d)) ?? 0)}
          muted={days.map((d) => [0, 6].includes(weekday(d)))} />
      </Card>
      <div className="r11">
        <Card title={sube ? "Mağaza tipleri" : "Kanallar"}>
          <Table stack cols={[{ head: kanal }, { head: "Ciro", num: true }, { head: "Pay", num: true }, { head: "Geçen yıl", num: true }, { head: "Marj", num: true }]}
            rows={CHANNELS.map((c) => {
              const v = s30.by.get(c.id), l = ly30.by.get(c.id)?.amount ?? 0, a = v?.amount ?? 0;
              return [c.label, tlc(a), pct(a / (s30.total || 1)), l ? <Delta v={a / l - 1} /> : "—", v && v.costed ? pct((v.costed - v.cost) / v.costed) : "—"];
            })} />
        </Card>
        <Card title={sube ? "Şube kırılımı" : "En büyük müşteriler"} note="Son 30 gün, önceki 30 güne göre değişim.">
          <Table stack cols={[{ head: sec.party.one }, { head: kanal }, { head: "Ciro", num: true }, ...(sube ? [{ head: "Pay", num: true }] : []), { head: "Değişim", num: true }]}
            rows={topCust.map((c) => { const pv = custPrev.get(c.id) ?? 0; return [c.name, sec.channels[c.channel], tlc(c.v), ...(sube ? [pct(c.v / (s30.total || 1))] : []), pv ? <Delta key="d" v={c.v / pv - 1} /> : "—"]; })} />
        </Card>
      </div>
      <div className="r11">
        <Card title="En çok satan ürünler" note="Son 30 gün, önceki 30 güne göre değişim.">
          <Table stack cols={[{ head: "Ürün" }, { head: "Ciro", num: true }, { head: "Değişim", num: true }, { head: "Marj", num: true }]}
            rows={prods.slice(0, 10).map((p) => [p.name, tlc(p.revenue), <Delta key="d" v={p.change} />, pct(p.margin)])} />
        </Card>
        <Card title="Yükselenler ve düşenler" note="Ciro değişimi, önceki 30 güne göre.">
          <Bars max={Math.max(...movers.map((m) => Math.abs(m.change)), 0.01)} rows={movers.map((m) => ({ label: m.name, value: Math.abs(m.change), display: <Delta v={m.change} />, color: m.change >= 0 ? "var(--ok)" : "var(--bad)" }))} />
        </Card>
      </div>
    </>
  );
}
