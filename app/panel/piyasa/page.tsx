import type { Metadata } from "next";
import { and, desc, eq, gte, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { canEnterPrices, canImport, requireCtx } from "@/lib/auth";
import { addDays, fmtDay, todayTR } from "@/lib/dates";
import { delta, int, pct, tl } from "@/lib/format";
import { FX_CODES, businessDays } from "@/lib/fx";
import { latestFxDate, syncFx } from "@/lib/fx-sync";
import { supplierPriceChanges } from "@/lib/market";
import { Card, Chip, Delta, Kpi, Legend, Table } from "@/components/ui";
import { LineChart } from "@/components/charts";
import { PageHead } from "@/components/header";
import { deletePrice } from "./actions";
import { PriceEntry, PriceUpload } from "./forms";
import { pointWord, sectorOf } from "@/lib/sectors";

export const metadata: Metadata = { title: "Piyasa" };
const nf4 = new Intl.NumberFormat("tr-TR", { minimumFractionDigits: 4, maximumFractionDigits: 4 });

/** Kurlar eksikse TCMB'den tamamlamayı dener; sayfayı en fazla 3 saniye bekletir. */
async function ensureFx(today: string) {
  const last = await latestFxDate();
  const lastBiz = businessDays(today, 5).at(-1);
  if (last && lastBiz && last >= addDays(lastBiz, -1)) return;
  await Promise.race([syncFx(last ? 7 : 90).catch(() => null), new Promise((r) => setTimeout(r, 3000))]);
}

export default async function Market() {
  const ctx = await requireCtx();
  const sec = sectorOf(ctx.tenant.sector);
  const tid = ctx.tenant.id, today = todayTR();
  await ensureFx(today);
  const since30 = addDays(today, -30);
  const [fx, products, cps, recent, purchases] = await Promise.all([
    db.select().from(s.fxRates).where(and(gte(s.fxRates.date, addDays(today, -90)), inArray(s.fxRates.code, FX_CODES))).orderBy(s.fxRates.date),
    db.select({ id: s.products.id, name: s.products.name, price: s.products.unitPrice }).from(s.products).where(eq(s.products.tenantId, tid)).orderBy(s.products.name),
    db.select().from(s.competitorPrices).where(and(eq(s.competitorPrices.tenantId, tid), gte(s.competitorPrices.observedOn, since30))),
    db.select({ id: s.competitorPrices.id, productId: s.competitorPrices.productId, competitor: s.competitorPrices.competitor, store: s.competitorPrices.store, price: s.competitorPrices.price, observedOn: s.competitorPrices.observedOn, enteredBy: s.competitorPrices.enteredBy, user: s.users.name })
      .from(s.competitorPrices).leftJoin(s.users, eq(s.competitorPrices.enteredBy, s.users.id))
      .where(eq(s.competitorPrices.tenantId, tid)).orderBy(desc(s.competitorPrices.createdAt)).limit(15),
    db.select({ date: s.purchases.date, productId: s.purchases.productId, supplier: s.purchases.supplier, qty: s.purchases.qty, amount: s.purchases.amount })
      .from(s.purchases).where(and(eq(s.purchases.tenantId, tid), gte(s.purchases.date, addDays(today, -120)))),
  ]);
  const pname = new Map(products.map((p) => [p.id, p.name]));

  // Kurlar
  const series = (code: string) => fx.filter((r) => r.code === code);
  const usd = series("USD"), eur = series("EUR");
  const dates = [...new Set(fx.map((r) => r.date))].slice(-60);
  const at = (arr: typeof usd, d: string) => arr.find((r) => r.date === d)?.selling ?? null;
  const fxKpi = (arr: typeof usd, label: string) => {
    if (!arr.length) return <Kpi label={label} value="—" sub="Kur verisi henüz yok" />;
    const last = arr[arr.length - 1], wk = arr[Math.max(0, arr.length - 6)];
    return <Kpi label={label} value={nf4.format(last.selling)} sub={<>Haftalık <Delta v={last.selling / wk.selling - 1} inverse />, {fmtDay(last.date)}</>} />;
  };

  // Rakip karşılaştırması (son 30 gün)
  const byProduct = new Map<string, number[]>();
  for (const c of cps) byProduct.set(c.productId, [...(byProduct.get(c.productId) ?? []), c.price]);
  const comp = products.filter((p) => byProduct.has(p.id)).map((p) => {
    const ps = byProduct.get(p.id)!, avg = ps.reduce((a, b) => a + b, 0) / ps.length;
    return { name: p.name, ours: p.price, avg, min: Math.min(...ps), n: ps.length, diff: p.price > 0 ? p.price / avg - 1 : null };
  }).sort((a, b) => (b.diff ?? -9) - (a.diff ?? -9));
  const pricier = comp.filter((c) => c.diff != null && c.diff > 0.02).length;

  // Tedarikçi fiyat değişimleri
  const changes = supplierPriceChanges(purchases).filter((c) => Math.abs(c.change) >= 0.005);
  const avgChange = changes.length ? changes.reduce((a, c) => a + c.change, 0) / changes.length : null;
  const competitors = [...new Set(cps.map((c) => c.competitor))].sort((a, b) => a.localeCompare(b, "tr"));

  return (
    <>
      <PageHead title="Piyasa" sub="Döviz, rakip fiyatları ve tedarikçi alış fiyatları" />
      <div className="kpis">
        {fxKpi(usd, "USD/TRY (TCMB satış)")}
        {fxKpi(eur, "EUR/TRY (TCMB satış)")}
        <Kpi label="Tedarikçi zammı, ortalama" value={avgChange == null ? "—" : delta(avgChange)} sub={changes.length ? `${changes.length} üründe son alış fiyatı değişti` : "Alış verisi bekleniyor"} />
        <Kpi label="Rakipten pahalı ürün" value={comp.length ? `${pricier} / ${comp.length}` : "—"} sub="Son 30 gün, %2 üzeri fark" />
      </div>
      {canEnterPrices(ctx.role) && (
        <Card title="Rakip fiyatı gir" note={`Sahada gördüğünüz raf veya teklif fiyatını girin. Rakip ve ${pointWord(sec)} bir sonraki giriş için hatırlanır.`} className="mb">
          <PriceEntry products={products.map((p) => ({ id: p.id, name: p.name }))} today={today} competitors={competitors} point={sec.point} />
        </Card>
      )}
      <div className="r2">
        <Card title="Rakip fiyat karşılaştırması" note="Son 30 günde girilen fiyatların ortalaması ve en düşüğü, liste fiyatımızla karşılaştırılır.">
          <Table stack cols={[{ head: "Ürün" }, { head: "Bizim fiyat", num: true }, { head: "Rakip ort.", num: true }, { head: "En düşük", num: true }, { head: "Gözlem", num: true }, { head: "Fark", num: true }, { head: "Durum" }]}
            rows={comp.map((c) => [c.name, c.ours > 0 ? tl(c.ours) : "—", tl(c.avg), tl(c.min), int(c.n), c.diff == null ? "—" : delta(c.diff),
              c.diff == null ? <Chip key="c" kind="warn">Liste fiyatı yok</Chip> : c.diff > 0.02 ? <Chip key="c" kind="bad">Pahalıyız</Chip> : c.diff < -0.02 ? <Chip key="c" kind="ok">Fiyat artırılabilir</Chip> : <Chip key="c" kind="ok">Rekabetçi</Chip>])} />
        </Card>
        <Card title="Döviz, son 60 iş günü" note="TCMB gösterge niteliğindeki döviz satış kuru, her iş günü otomatik güncellenir. İthal girdili ürünlerde maliyete birkaç hafta gecikmeyle yansır.">
          {dates.length > 1 ? <>
            <Legend items={[{ name: "EUR/TRY", color: "var(--ink)" }, { name: "USD/TRY", color: "var(--acc)" }]} />
            <LineChart label="Döviz kurları" fmt="num" labels={dates.map(fmtDay)} series={[{ values: dates.map((d) => at(eur, d)), color: "var(--ink)" }, { values: dates.map((d) => at(usd, d)), color: "var(--acc)", width: 2.5 }]} />
          </> : <p className="hint">Kurlar henüz çekilemedi. Sunucunun TCMB'ye (www.tcmb.gov.tr) erişebildiğinden emin olun.</p>}
        </Card>
      </div>
      <div className="r11">
        <Card title="Tedarikçi alış fiyatı değişimleri" note="ERP'deki alış faturalarından: ürünün son alış birim fiyatı, bir önceki alışla karşılaştırılır.">
          <Table stack cols={[{ head: "Ürün" }, { head: "Tedarikçi" }, { head: "Önceki", num: true }, { head: "Son", num: true }, { head: "Değişim", num: true }, { head: "Son alış" }]}
            rows={changes.slice(0, 15).map((c) => [pname.get(c.productId) ?? "—", c.supplier, tl(c.prev), tl(c.last), <Delta key="d" v={c.change} inverse />, fmtDay(c.lastDate)])} />
        </Card>
        <Card title="Son girilen rakip fiyatları">
          <Table stack cols={[{ head: "Tarih" }, { head: "Ürün" }, { head: `Rakip, ${pointWord(sec)}` }, { head: "Fiyat", num: true }, { head: "Giren" }, { head: "" }]}
            rows={recent.map((r) => [fmtDay(r.observedOn), pname.get(r.productId) ?? "—", <span key="c">{r.competitor}{r.store && <small style={{ display: "block", color: "var(--mute)" }}>{r.store}</small>}</span>, tl(r.price), r.user ?? "—",
              canImport(ctx.role) || r.enteredBy === ctx.user.id ? <form key="x" action={deletePrice}><input type="hidden" name="id" value={r.id} /><button className="ghost" type="submit" aria-label="Sil">Sil</button></form> : null])} />
          {canEnterPrices(ctx.role) && <><h2 style={{ marginTop: 22 }}>Toplu yükleme</h2><PriceUpload point={sec.point} /></>}
        </Card>
      </div>
    </>
  );
}
