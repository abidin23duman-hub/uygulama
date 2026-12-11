import type { Metadata } from "next";
import { requireCtx } from "@/lib/auth";
import * as q from "@/lib/queries";
import { addDays, fmtDay, parseYmd, todayTR } from "@/lib/dates";
import { GUNLER, pct, tl, tlc } from "@/lib/format";
import { cashForecast, dso } from "@/lib/metrics";
import { Bars, Card, Chip, Kpi, Legend, Table } from "@/components/ui";
import { LineChart } from "@/components/charts";
import { PageHead } from "@/components/header";

export const metadata: Metadata = { title: "Finans" };

const KIND: Record<string, string> = { havale: "Havale / EFT", verilen_cek: "Verilen çek", alinan_cek: "Alınan çek", maas: "Maaş", kamu: "SGK ve vergi", diger: "Diğer" };

export default async function Finance() {
  const { tenant } = await requireCtx();
  const tid = tenant.id, today = todayTR(), ref = addDays(today, -1);
  const [s30, custs, accounts, items, lines] = await Promise.all([
    q.salesSummary(tid, addDays(ref, -29), ref),
    q.customers(tid),
    q.cashAccounts(tid),
    q.cashItems(tid, addDays(today, 1), addDays(today, 30)),
    q.creditLines(tid),
  ]);
  const avg = s30.total / 30;
  const cash = accounts.reduce((a, b) => a + b.balance, 0);
  const fc = cashForecast({ today, start: cash, avgDaily: avg, items: items.map((i) => ({ dueDate: i.dueDate, amount: i.amount })) });
  const minIdx = fc.points.indexOf(fc.min);
  const aging = [
    { label: "0–30 gün", v: custs.reduce((a, c) => a + c.due0to30, 0), color: "var(--ok)" },
    { label: "31–60 gün", v: custs.reduce((a, c) => a + c.due31to60, 0), color: "var(--warn)" },
    { label: "61–90 gün", v: custs.reduce((a, c) => a + c.due61to90, 0), color: "var(--acc)" },
    { label: "90+ gün", v: custs.reduce((a, c) => a + c.due90plus, 0), color: "var(--bad)" },
  ];
  const ar = aging.reduce((a, b) => a + b.v, 0);
  const week = items.filter((i) => i.amount < 0 && i.dueDate <= addDays(today, 7));
  const limit = lines.reduce((a, l) => a + l.limitAmount, 0), used = lines.reduce((a, l) => a + l.used, 0);
  const risky = custs
    .map((c) => ({ ...c, bal: c.due0to30 + c.due31to60 + c.due61to90 + c.due90plus, od: c.due31to60 + c.due61to90 + c.due90plus }))
    .filter((c) => (c.creditLimit > 0 && c.bal > c.creditLimit * 0.85) || c.due61to90 + c.due90plus > 0)
    .sort((a, b) => b.bal / (b.creditLimit || 1) - a.bal / (a.creditLimit || 1))
    .slice(0, 8);

  return (
    <>
      <PageHead title="Finans" sub="Nakit, alacaklar, ödemeler ve krediler" />
      <div className="kpis">
        <Kpi label="Kasa ve banka" value={tlc(cash)} sub="Son eşitlemedeki bakiye" />
        <Kpi label="Toplam alacak" value={tlc(ar)} sub={`DSO ${dso(ar, s30.total)} gün`} />
        <Kpi label="Bu hafta ödemeler" value={tlc(-week.reduce((a, i) => a + i.amount, 0))} sub={`${week.length} kalem`} />
        <Kpi label="30 gün en düşük nakit" value={tlc(fc.min.balance)} sub={fmtDay(fc.min.date)} />
        <Kpi label="Kredi limiti doluluğu" value={limit ? pct(used / limit) : "—"} sub={`Kullanılabilir ${tlc(limit - used)}`} />
      </div>
      <div className="r2">
        <Card title={`Nakit ${fmtDay(fc.min.date)} tarihinde ${tlc(fc.min.balance)} ile dibi görüyor`} note="30 günlük tahmin: beklenen tahsilatlar (son 30 günün günlük ortalamasının %90'ı), çekler, tedarikçi ödemeleri, maaş ve vergi.">
          <Legend items={[{ name: "Tahmini bakiye", color: "var(--acc)" }, { name: "Güvenlik eşiği (2 günlük ciro)", color: "var(--ink)", dashed: true }]} />
          <LineChart label="30 günlük nakit tahmini" fmt="tl" hline={avg * 2} labels={fc.points.map((p) => fmtDay(p.date))}
            series={[{ values: fc.points.map((p) => p.balance), color: "var(--acc)", width: 3, area: true }]}
            annotate={{ index: minIdx, value: fc.min.balance, text: "En düşük " + tlc(fc.min.balance) }} />
        </Card>
        <Card title="Alacak yaşlandırma" note={`Toplam ${tlc(ar)}.`}>
          <Bars rows={aging.map((a) => ({ label: a.label, value: a.v, display: tlc(a.v), color: a.color }))} />
          <h2 style={{ marginTop: 22 }}>Kredi limitleri</h2>
          <p className="note">Kullanım oranı.</p>
          <Bars max={1} rows={lines.map((l) => { const r = l.used / (l.limitAmount || 1); return { label: l.name, value: r, display: pct(r), color: r > 0.85 ? "var(--bad)" : "var(--ink)" }; })} />
        </Card>
      </div>
      <div className="r11">
        <Card title="Ödeme ve tahsilat takvimi, 30 gün">
          <Table stack cols={[{ head: "Tarih" }, { head: "Taraf" }, { head: "Tür" }, { head: "Tutar", num: true }]}
            rows={items.map((i) => [`${fmtDay(i.dueDate)} ${GUNLER[parseYmd(i.dueDate).getUTCDay()].slice(0, 3)}`, i.party, KIND[i.kind], <b key="a" className={i.amount < 0 ? "dn" : "up"}>{i.amount < 0 ? "−" : "+"}{tl(Math.abs(i.amount))}</b>])} />
        </Card>
        <Card title="Hesaplar">
          <Table cols={[{ head: "Hesap" }, { head: "Bakiye", num: true }]} rows={[...accounts.map((a) => [a.name, tl(a.balance)]), [<b key="t">Toplam</b>, <b key="v">{tl(cash)}</b>]]} />
          <h2 style={{ marginTop: 22 }}>Limit aşımı veya riskli müşteriler</h2>
          <Table stack cols={[{ head: "Müşteri" }, { head: "Bakiye", num: true }, { head: "Limit", num: true }, { head: "Vadesi geçen", num: true }]}
            rows={risky.map((c) => [c.name, tlc(c.bal), c.creditLimit && c.bal > c.creditLimit ? <Chip key="l" kind="bad">{tlc(c.creditLimit)}</Chip> : tlc(c.creditLimit), tlc(c.od)])} />
        </Card>
      </div>
    </>
  );
}
