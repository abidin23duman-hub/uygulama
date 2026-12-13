import type { Metadata } from "next";
import { requireCtx } from "@/lib/auth";
import * as q from "@/lib/queries";
import { addDays, daysBetween, fmtDay, monthName, todayTR, weekday } from "@/lib/dates";
import { GUNLER, pct, tlc } from "@/lib/format";
import { cashForecast, dso, lastYear, monthRun } from "@/lib/metrics";
import { channelsFor, channelWord, sectorOf } from "@/lib/sectors";
import { Bars, Card, Chip, Delta, Kpi, Legend, Table } from "@/components/ui";
import { LineChart } from "@/components/charts";
import { PageHead } from "@/components/header";
import { canImport } from "@/lib/auth";
import { aiGate } from "@/lib/ai/config";
import { cached, type Comment } from "@/lib/ai/insights";
import { DailyComment } from "./yorum";

export const metadata: Metadata = { title: "Günün özeti" };
// Günün yorumu ilk açılışta üretilir
export const maxDuration = 60;

type Alert = { kind: "ok" | "warn" | "bad"; title: string; text: string };

export default async function Overview() {
  const { tenant, access, role } = await requireCtx();
  const sec = sectorOf(tenant.sector), CHANNELS = channelsFor(sec), party = sec.party.one.toLocaleLowerCase("tr-TR");
  const tid = tenant.id, today = todayTR(), ref = addDays(today, -1), from30 = addDays(ref, -29);
  const [daily, s30, ly30, target, custs, accounts, items, lots] = await Promise.all([
    q.dailyTotals(tid, addDays(ref, -400), ref),
    q.salesSummary(tid, from30, ref),
    q.salesSummary(tid, lastYear(from30), lastYear(ref)),
    q.monthTarget(tid, ref.slice(0, 7)),
    q.customers(tid),
    q.cashAccounts(tid),
    q.cashItems(tid, addDays(today, 1), addDays(today, 30)),
    q.stockLots(tid),
  ]);

  if (!daily.size) {
    return (<><PageHead title="Günün özeti" sub="Henüz veri yok" /><Card title="Başlamak için satış verisi yükleyin" note="Veri kaynakları sayfasından Excel veya CSV dosyası yükleyebilir ya da ERP bağlantısı kurabilirsiniz.">{null}</Card></>);
  }

  const ai = aiGate(tenant, access);
  const comment = ai.ok ? await cached<Comment>(tid, "yorum") : null;
  const run = monthRun(daily, ref, target);
  const yest = daily.get(ref) ?? 0, yestLy = daily.get(lastYear(ref)) ?? 0;
  const cash = accounts.reduce((a, b) => a + b.balance, 0);
  const fc = cashForecast({ today, start: cash, avgDaily: s30.total / 30, items: items.map((i) => ({ dueDate: i.dueDate, amount: i.amount })) });
  const ar = custs.reduce((a, c) => a + c.due0to30 + c.due31to60 + c.due61to90 + c.due90plus, 0);
  const overdue = custs.reduce((a, c) => a + c.due31to60 + c.due61to90 + c.due90plus, 0);
  const over90 = custs.reduce((a, c) => a + c.due90plus, 0);
  const custTotal = await q.customerTotals(tid, from30, ref);
  const topCust = custs.map((c) => ({ name: c.name, v: custTotal.get(c.id) ?? 0 })).sort((a, b) => b.v - a.v).slice(0, 5);
  const nearLots = lots.map((l) => ({ ...l, left: daysBetween(today, l.expiry) })).filter((l) => l.left >= 0 && l.left <= 30);
  const cekIn = items.filter((i) => i.kind === "alinan_cek"), cekOut = items.filter((i) => i.kind === "verilen_cek");
  const cekInSum = cekIn.reduce((a, i) => a + i.amount, 0), cekOutSum = -cekOut.reduce((a, i) => a + i.amount, 0);
  const cekWeek = cekOut.filter((i) => i.dueDate <= addDays(today, 7));
  const cheques = [...cekIn, ...cekOut].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const gap = run.mtd / (run.mtdTarget || 1) - 1;
  const pgap = run.projection / (run.target || 1) - 1;

  const alerts: Alert[] = [];
  alerts.push({ kind: pgap < 0 ? "bad" : "ok", title: `Ay sonu tahmini hedefin ${pgap < 0 ? pct(-pgap) + " gerisinde" : pct(pgap) + " önünde"}`, text: `Tahmin ${tlc(run.projection)}, hedef ${tlc(run.target)}.` });
  if (sec.modules.alacak) for (const c of custs) {
    const bal = c.due0to30 + c.due31to60 + c.due61to90 + c.due90plus;
    if (c.creditLimit > 0 && bal > c.creditLimit) alerts.push({ kind: "bad", title: `${c.name} kredi limitini ${pct(bal / c.creditLimit - 1)} aştı`, text: `Bakiye ${tlc(bal)}, limit ${tlc(c.creditLimit)}. Yeni sevkiyat öncesi tahsilat önerilir.` });
  }
  const urgent = nearLots.filter((l) => l.left <= 10);
  if (sec.modules.cek && cekWeek.length) alerts.push({ kind: "warn", title: `Bu hafta ${cekWeek.length} verilen çekin vadesi geliyor`, text: `Toplam ${tlc(-cekWeek.reduce((a, i) => a + i.amount, 0))}. Hesapta karşılığı hazır olmalı.` });
  if (sec.modules.skt && urgent.length) alerts.push({ kind: "warn", title: `${urgent.length} partinin ${sec.id === "ilac" ? "miadına" : "son kullanma tarihine"} 10 günden az kaldı`, text: `Toplam ${tlc(urgent.reduce((a, l) => a + l.value, 0))} değerinde stok.` });
  alerts.push({ kind: fc.min.balance < (s30.total / 30) * 2 ? "bad" : "warn", title: `Nakit ${fmtDay(fc.min.date)} tarihinde en düşük seviyeye iniyor`, text: `Beklenen bakiye ${tlc(fc.min.balance)}.` });
  if (sec.modules.alacak && over90 > 0) alerts.push({ kind: "warn", title: `90 günü geçen alacak ${tlc(over90)}`, text: `Toplam alacağın ${pct(over90 / (ar || 1))}'i.` });

  return (
    <>
      <PageHead title="Günün özeti" sub="Dün kapanan gün ve ayın gidişatı" />
      <div className="kpis">
        <Kpi label={`Dünkü ciro (${GUNLER[weekday(ref)]})`} value={tlc(yest)} sub={yestLy ? <>Geçen yıl aynı gün <Delta v={yest / yestLy - 1} /></> : "Geçen yıl verisi yok"} />
        <Kpi label="Ay başından beri" value={tlc(run.mtd)} sub={<>{run.mtdLastYear ? <>Geçen yıl <Delta v={run.mtd / run.mtdLastYear - 1} />, </> : null}hedef <Delta v={gap} /></>} />
        <Kpi label="Ay sonu tahmini" value={tlc(run.projection)} sub={`Hedef ${tlc(run.target)}`} />
        <Kpi label="Kasa ve banka" value={tlc(cash)} sub={sec.modules.cek ? `30 gün çek: +${tlc(cekInSum)} / −${tlc(cekOutSum)}` : `30 gün içinde en düşük ${tlc(fc.min.balance)}`} />
        {sec.modules.alacak
          ? <Kpi label="Vadesi geçen alacak" value={tlc(overdue)} sub={`Gün cinsinden alacak (DSO) ${dso(ar, s30.total)}`} />
          : <Kpi label={`En yüksek cirolu ${party}, 30 gün`} value={topCust[0]?.name ?? "—"} sub={topCust[0] ? `${tlc(topCust[0].v)}, pay ${pct(topCust[0].v / (s30.total || 1))}` : ""} />}
        <Kpi label="Brüt marj, 30 gün" value={s30.margin == null ? "—" : pct(s30.margin)} sub={s30.margin == null ? "Maliyet verisi yok" : `Brüt kâr ${tlc(s30.total * s30.margin)}`} />
      </div>
      {ai.ok && (
        <Card title="Günün yorumu" className="mb">
          <DailyComment initial={comment ? { comment: comment.content, at: comment.createdAt.toISOString() } : null} canRefresh={canImport(role)} />
        </Card>
      )}
      <div className="r2">
        <Card title={`${monthName(ref)}, hedefin ${gap >= 0 ? pct(gap) + " önünde" : pct(-gap) + " gerisinde"} gidiyor`} note={target ? "Kümülatif ciro ve girilen aylık hedef." : `Kümülatif ciro. Hedef girilmediği için geçen yılın ${monthName(ref)} ayının %42 fazlası kullanıldı.`}>
          <Legend items={[{ name: "Bu ay", color: "var(--acc)" }, { name: "Tahmin", color: "var(--acc)", dashed: true }, { name: "Hedef", color: "var(--ink)", dashed: true }, { name: "Geçen yıl", color: "var(--ly)" }]} />
          <LineChart label="Ay içi kümülatif ciro" fmt="tl" zero labels={run.cumLastYear.map((_, i) => String(i + 1))} series={[
            { values: run.cumLastYear, color: "var(--ly)" },
            { values: run.cumTarget, color: "var(--ink)", dash: "5 4", width: 1.5 },
            { values: run.cumProjection, color: "var(--acc)", dash: "2 4", endLabel: false },
            { values: run.cum, color: "var(--acc)", width: 3.5, area: true, dot: true },
          ]} />
        </Card>
        <Card title="Bugün ilgilenilmesi gerekenler">
          <ul className="alerts">
            {alerts.map((a) => <li key={a.title} className={a.kind}><div><b>{a.title}</b><span>{a.text}</span></div></li>)}
          </ul>
        </Card>
      </div>
      <div className="r3">
        <Card title={`${channelWord(sec)} kırılımı, 30 gün`} note="Ciro, pay ve geçen yıla göre değişim.">
          <Bars rows={CHANNELS.map((c) => ({ label: c.label, value: s30.by.get(c.id)?.amount ?? 0, display: tlc(s30.by.get(c.id)?.amount ?? 0), color: c.color }))} />
          <div style={{ marginTop: 12 }}>
            <Table cols={[{ head: channelWord(sec) }, { head: "Pay", num: true }, { head: "Geçen yıl", num: true }]} rows={CHANNELS.map((c) => {
              const v = s30.by.get(c.id)?.amount ?? 0, l = ly30.by.get(c.id)?.amount ?? 0;
              return [c.label, pct(v / (s30.total || 1)), l ? <Delta v={v / l - 1} /> : "—"];
            })} />
          </div>
        </Card>
        <Card title={`En yüksek cirolu 5 ${party}`} note="Son 30 gün cirosu.">
          <Bars rows={topCust.map((c) => ({ label: c.name, value: c.v, display: tlc(c.v) }))} />
        </Card>
        {sec.modules.skt ? (
          <Card title={`${sec.sktLabel} yaklaşanlar`} note="En yakın 5 parti.">
            <Table cols={[{ head: "Ürün" }, { head: "Kalan", num: true }, { head: "Değer", num: true }]} rows={nearLots.slice(0, 5).map((l) => [l.product, <Chip key="c" kind={l.left <= 10 ? "bad" : "warn"}>{l.left} gün</Chip>, tlc(l.value)])} />
          </Card>
        ) : (
          <Card title="Çek ve senet, 30 gün" note={`Alınan ${tlc(cekInSum)}, verilen ${tlc(cekOutSum)}. En yakın vadeler.`}>
            <Table cols={[{ head: "Vade" }, { head: "Taraf" }, { head: "Tutar", num: true }]} rows={cheques.slice(0, 6).map((i) => [fmtDay(i.dueDate), i.party, <b key="a" className={i.amount < 0 ? "dn" : "up"}>{i.amount < 0 ? "−" : "+"}{tlc(Math.abs(i.amount))}</b>])} />
          </Card>
        )}
      </div>
    </>
  );
}
