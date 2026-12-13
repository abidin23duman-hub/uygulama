import type { Metadata } from "next";
import { canImport, requireCtx } from "@/lib/auth";
import { aiGate, aiPlanOk } from "@/lib/ai/config";
import { cached, type Advice } from "@/lib/ai/insights";
import { forecasts } from "@/lib/forecast-data";
import { fmtDay } from "@/lib/dates";
import { pct, tlc } from "@/lib/format";
import { Card, Chip, Kpi, Table } from "@/components/ui";
import { PageHead } from "@/components/header";
import { AiOff } from "@/components/ai";
import { AdviceList } from "./advice";

export const metadata: Metadata = { title: "Akıllı tahmin" };
export const maxDuration = 60;

const STOCK = { kritik: ["bad", "Kritik"], az: ["warn", "Az"], siparis: ["warn", "Sipariş zamanı"], fazla: ["warn", "Fazla stok"], normal: ["ok", "Yeterli"], satis_yok: ["warn", "Satış yok"] } as const;
const ORDER = { gecikti: ["bad", "Sipariş gecikti"], azaliyor: ["warn", "Alımı azalıyor"], bekleniyor: ["ok", "Sipariş bekleniyor"], duzenli: ["ok", "Düzenli"], yetersiz_veri: ["warn", "Az veri"] } as const;
const RISK = { yuksek: ["bad", "Yüksek"], orta: ["warn", "Orta"], dusuk: ["ok", "Düşük"] } as const;

export default async function Forecast() {
  const ctx = await requireCtx();
  if (!aiPlanOk(ctx.tenant, ctx.access)) {
    return (<><PageHead title="Akıllı tahmin" sub="Stok, sipariş ve tahsilat tahminleri" /><Card title="Bu özellik Profesyonel pakette">{<AiOff gate={{ ok: false, reason: "plan" }} owner={ctx.role === "owner"} app={ctx.app} />}</Card></>);
  }
  const f = await forecasts(ctx.tenant);
  const gate = aiGate(ctx.tenant, ctx.access);
  const advice = gate.ok ? await cached<Advice>(ctx.tenant.id, "tahmin") : null;
  const party = f.party.one.toLocaleLowerCase("tr-TR");

  const stockAlerts = f.stock.filter((x) => x.status === "kritik" || x.status === "az");
  const orderSum = stockAlerts.reduce((a, x) => a + x.order, 0);
  const stockShow = f.stock.filter((x) => x.status !== "normal");
  const stockOk = f.stock.length - stockShow.length;
  const orderWatch = f.orders.filter((o) => o.status === "gecikti" || o.status === "azaliyor" || o.status === "bekleniyor")
    .sort((a, b) => ["gecikti", "azaliyor", "bekleniyor"].indexOf(a.status) - ["gecikti", "azaliyor", "bekleniyor"].indexOf(b.status) || b.avgOrder - a.avgOrder);
  const highRisk = f.risks.filter((r) => r.level === "yuksek");

  return (
    <>
      <PageHead title="Akıllı tahmin" sub="Stok tükenme, sipariş ve tahsilat riski tahminleri" />
      <div className="kpis">
        <Kpi label="Bir hafta içinde tükenecek ürün" value={String(stockAlerts.length)} sub={stockAlerts.length ? `Önerilen sipariş ${tlc(orderSum)} (maliyet)` : "Stok yeterli görünüyor"} />
        <Kpi label={`Siparişi geciken ${party}`} value={String(f.orders.filter((o) => o.status === "gecikti").length)} sub={`Alımı azalan: ${f.orders.filter((o) => o.status === "azaliyor").length}`} />
        {f.alacak && <Kpi label="Tahsilat riski yüksek" value={String(highRisk.length)} sub={highRisk.length ? `Bakiye ${tlc(highRisk.reduce((a, r) => a + r.balance, 0))}` : "Yüksek riskli cari yok"} />}
      </div>
      <Card title="Bugün yapılması önerilenler" className="mb" note="Aşağıdaki tahminlere dayanarak yapay zekâ tarafından hazırlanır.">
        {gate.ok ? <AdviceList initial={advice ? { advice: advice.content, at: advice.createdAt.toISOString() } : null} canRefresh={canImport(ctx.role)} /> : <AiOff gate={gate} owner={ctx.role === "owner"} app={ctx.app} />}
      </Card>
      <Card title="Stok tükenme ve sipariş önerisi" className="mb" note="Günlük tüketim: son 14 ve 42 günün satış maliyeti, geçen yılın aynı dönemine göre mevsim düzeltmesiyle. Sipariş önerisi 3 gün tedarik süresi ve 14 günlük hedef stokla hesaplanır, tutarlar maliyet değeridir.">
        {stockShow.length ? (
          <Table stack cols={[{ head: "Ürün" }, { head: "Durum" }, { head: "Yeter", num: true }, { head: "Tükenme", num: true }, { head: "Eldeki stok", num: true }, { head: "Önerilen sipariş", num: true }]}
              rows={stockShow.slice(0, 20).map((x) => [x.name, <Chip key="s" kind={STOCK[x.status][0]}>{STOCK[x.status][1]}</Chip>, x.cover == null ? "—" : `${Math.floor(x.cover)} gün`, x.runOut ? fmtDay(x.runOut) : "—", tlc(x.stock), x.order > 0 ? <b key="o">{tlc(x.order)}</b> : "—"])} />
        ) : <p className="empty">{f.stock.length ? "Tüm ürünlerde stok yeterli." : "Stok partisi kaydı yok. Stok verisi yüklendiğinde tahmin burada görünür."}</p>}
        {stockShow.length > 0 && stockOk > 0 && <p className="hint" style={{ marginTop: 8 }}>{stockOk} üründe stok 17 günden fazla yetiyor.</p>}
      </Card>
      <Card title={`${f.party.many} sipariş beklentisi`} className="mb" note={`Son 120 günde satış yapılan günlerden her ${party} için tipik sipariş aralığı hesaplanır. Bu aralığın 1,5 katını geçen ${party} "gecikti", son 4 haftalık alımı önceki 8 haftaya göre %30'dan fazla düşen "azalıyor" sayılır.`}>
        {orderWatch.length ? (
          <Table stack cols={[{ head: f.party.one }, { head: "Durum" }, { head: "Tipik aralık", num: true }, { head: "Son sipariş", num: true }, { head: "Ort. sipariş", num: true }, { head: "4 hafta", num: true }]}
              rows={orderWatch.slice(0, 20).map((o) => [o.name, <Chip key="s" kind={ORDER[o.status][0]}>{ORDER[o.status][1]}</Chip>, o.interval ? `${Math.round(o.interval)} gün` : "—", o.last ? `${fmtDay(o.last)} (${o.since} gün)` : "—", tlc(o.avgOrder), o.trend == null ? "—" : <b key="t" className={o.trend < 0 ? "dn" : "up"}>{o.trend < 0 ? "−" : "+"}{pct(Math.abs(o.trend))}</b>])} />
        ) : <p className="empty">Tüm {f.party.many.toLocaleLowerCase("tr-TR")} her zamanki sıklıkta sipariş veriyor.</p>}
      </Card>
      {f.alacak && (
        <Card title="Tahsilat riski" note="0-100 arası puan: vadesi geçen alacak payı, 90 günü aşan pay, kredi limiti aşımı ve borç taşırken alımların düşmesi.">
          <Table stack cols={[{ head: f.party.one }, { head: "Risk" }, { head: "Puan", num: true }, { head: "Bakiye", num: true }, { head: "Vadesi geçen", num: true }, { head: "Nedenler" }]}
              rows={f.risks.slice(0, 15).map((r) => [r.name, <Chip key="r" kind={RISK[r.level][0]}>{RISK[r.level][1]}</Chip>, String(r.score), tlc(r.balance), tlc(r.overdue), r.reasons.join(", ") || "—"])} />
        </Card>
      )}
    </>
  );
}
