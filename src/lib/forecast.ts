import { addDays, daysBetween, type Ymd } from "./dates";

/**
 * Akıllı tahmin hesapları (saf fonksiyonlar). Yapay zekâ yalnızca bu sonuçları yorumlar;
 * rakamlar her zaman buradaki açıklanabilir kurallardan gelir.
 */

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const range = (from: Ymd, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i));

// ---------------------------------------------------------------- Stok tükenme ve sipariş önerisi

export type StockInput = {
  name: string;
  /** Eldeki stok, maliyet değeriyle (TL) */
  stock: number;
  /** Tarih → o günkü satışın maliyeti (maliyet yoksa ciro) */
  daily: Map<Ymd, number>;
};

export type StockForecast = {
  name: string;
  stock: number;
  /** Önümüzdeki günler için beklenen günlük tüketim (maliyet TL) */
  demand: number;
  /** Stoğun yeteceği gün; tüketim yoksa null */
  cover: number | null;
  /** Tahmini tükenme tarihi */
  runOut: Ymd | null;
  /** Önerilen sipariş (maliyet TL): tedarik süresi + hedef gün kadar ihtiyaç − eldeki stok */
  order: number;
  /** Geçen yılın aynı dönemine göre mevsim katsayısı */
  season: number;
  status: "kritik" | "az" | "siparis" | "normal" | "fazla" | "satis_yok";
};

/**
 * Beklenen günlük tüketim: son 14 günün ortalaması (%60) ile son 42 günün ortalaması (%40),
 * geçen yılın önümüzdeki 14 günü / geçen yılın son 14 günü oranıyla (0,6-1,6 arası) mevsime göre düzeltilir.
 */
export function stockForecast(p: StockInput, ref: Ymd, opts: { lead?: number; target?: number } = {}): StockForecast {
  const lead = opts.lead ?? 3, target = opts.target ?? 14;
  const v = (d: Ymd) => p.daily.get(d) ?? 0;
  const a14 = avg(range(addDays(ref, -13), 14).map(v));
  const a42 = avg(range(addDays(ref, -41), 42).map(v));
  const lyPast = avg(range(addDays(ref, -364 - 13), 14).map(v));
  const lyNext = avg(range(addDays(ref, -364 + 1), 14).map(v));
  const season = lyPast > 0 && lyNext > 0 ? Math.min(1.6, Math.max(0.6, lyNext / lyPast)) : 1;
  const demand = (0.6 * a14 + 0.4 * a42) * season;
  if (demand <= 0) return { name: p.name, stock: p.stock, demand: 0, cover: null, runOut: null, order: 0, season, status: "satis_yok" };
  const cover = p.stock / demand;
  const order = Math.max(0, demand * (lead + target) - p.stock);
  const status = cover <= lead ? "kritik" : cover <= lead + 4 ? "az" : cover <= lead + target ? "siparis" : cover > 90 ? "fazla" : "normal";
  return { name: p.name, stock: p.stock, demand, cover, runOut: addDays(ref, Math.floor(cover)), order, season, status };
}

// ---------------------------------------------------------------- Müşteri sipariş beklentisi

export type OrderInput = { name: string; days: Map<Ymd, number> };
export type OrderForecast = {
  name: string;
  /** Son 120 gündeki sipariş (satış) günü sayısı */
  orders: number;
  /** İki sipariş arası tipik gün (medyan) */
  interval: number | null;
  last: Ymd | null;
  since: number | null;
  /** Beklenen sonraki sipariş tarihi */
  next: Ymd | null;
  /** Sipariş başına ortalama tutar */
  avgOrder: number;
  /** Son 4 haftanın haftalık cirosu / önceki 8 haftanın haftalık ortalaması − 1 */
  trend: number | null;
  status: "gecikti" | "bekleniyor" | "duzenli" | "azaliyor" | "yetersiz_veri";
};

const median = (xs: number[]) => {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b), m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

export function orderForecast(c: OrderInput, ref: Ymd): OrderForecast {
  const from = addDays(ref, -119);
  const dates = [...c.days.entries()].filter(([d, v]) => d >= from && d <= ref && v > 0).map(([d]) => d).sort();
  const sum = (a: Ymd, b: Ymd) => [...c.days.entries()].reduce((t, [d, v]) => (d >= a && d <= b ? t + v : t), 0);
  const recent = sum(addDays(ref, -27), ref) / 4, before = sum(addDays(ref, -83), addDays(ref, -28)) / 8;
  const trend = before > 0 ? recent / before - 1 : null;
  const avgOrder = dates.length ? sum(from, ref) / dates.length : 0;
  const last = dates[dates.length - 1] ?? null;
  const since = last ? daysBetween(last, ref) : null;
  if (dates.length < 4) return { name: c.name, orders: dates.length, interval: null, last, since, next: null, avgOrder, trend, status: "yetersiz_veri" };
  const gaps = dates.slice(1).map((d, i) => daysBetween(dates[i], d));
  const interval = median(gaps);
  const next = addDays(last as Ymd, Math.round(interval));
  const late = (since as number) > Math.max(interval * 1.5, interval + 2);
  const status = late ? "gecikti" : trend != null && trend <= -0.3 ? "azaliyor" : next <= addDays(ref, 2) && interval >= 3 ? "bekleniyor" : "duzenli";
  return { name: c.name, orders: dates.length, interval, last, since, next, avgOrder, trend, status };
}

// ---------------------------------------------------------------- Tahsilat riski

export type CollectionInput = {
  name: string; limit: number;
  d0: number; d31: number; d61: number; d90: number;
  /** orderForecast'taki satış eğilimi */
  trend: number | null;
};
export type CollectionRisk = {
  name: string; balance: number; overdue: number; usage: number | null;
  score: number; level: "yuksek" | "orta" | "dusuk";
  reasons: string[];
};

/**
 * 0-100 arası risk puanı: vadesi geçen payı (35), 90+ gün payı (25), limit aşımı (20),
 * borç taşırken alımların düşmesi (20). Bakiyesi olmayan müşterinin riski 0'dır.
 */
export function collectionRisk(c: CollectionInput): CollectionRisk {
  const balance = c.d0 + c.d31 + c.d61 + c.d90, overdue = c.d31 + c.d61 + c.d90;
  const usage = c.limit > 0 ? balance / c.limit : null;
  if (balance <= 0) return { name: c.name, balance, overdue, usage, score: 0, level: "dusuk", reasons: [] };
  const reasons: string[] = [];
  const pOver = overdue / balance, p90 = c.d90 / balance;
  const lim = usage == null ? 0 : Math.min(1, Math.max(0, (usage - 0.8) / 0.4));
  const drop = c.trend == null ? 0 : Math.min(1, Math.max(0, -c.trend / 0.5));
  const score = Math.round(35 * pOver + 25 * Math.min(1, p90 * 2) + 20 * lim + 20 * drop * (pOver > 0.2 ? 1 : 0.5));
  if (pOver >= 0.3) reasons.push(`vadesi geçen pay %${Math.round(pOver * 100)}`);
  if (c.d90 > 0 && p90 >= 0.1) reasons.push(`90 günü aşan pay %${Math.round(p90 * 100)}`);
  if (usage != null && usage > 1) reasons.push(`kredi limiti %${Math.round((usage - 1) * 100)} aşılmış`);
  if (drop >= 0.4) reasons.push(`son 4 haftada alımlar %${Math.round(-(c.trend as number) * 100)} düşmüş`);
  return { name: c.name, balance, overdue, usage, score, level: score >= 40 ? "yuksek" : score >= 22 ? "orta" : "dusuk", reasons };
}
