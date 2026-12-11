import { addDays, daysBetween, monthLength, monthStart, weekday, type Ymd } from "./dates";

/** Geçen yılın aynı haftanın gününe denk gelen tarih (52 hafta önce). */
export const lastYear = (d: Ymd) => addDays(d, -364);

export type MonthRun = {
  days: number;          // ayın gün sayısı
  elapsed: number;       // ref tarihine kadar geçen gün
  cum: (number | null)[];
  cumLastYear: number[];
  cumTarget: number[];
  cumProjection: (number | null)[];
  mtd: number;
  mtdLastYear: number;
  mtdTarget: number;
  target: number;
  projection: number;
  lastYearFull: number;
};

/**
 * Ay içi gidişat. daily: tarih → ciro. ref: son kapanmış gün.
 * Hedef verilmezse geçen yılın aynı ayının %42 fazlası kullanılır (nominal büyüme varsayımı).
 * Ay sonu tahmini: bu ayın geçen yıla oranı, geçen yılın kalan günlerine uygulanır,
 * böylece hafta sonu ve ay sonu yoğunluğu gibi mevsimsellik korunur.
 */
export function monthRun(daily: Map<Ymd, number>, ref: Ymd, target?: number): MonthRun {
  const m0 = monthStart(ref);
  const L = monthLength(ref);
  const elapsed = daysBetween(m0, ref) + 1;
  const ly = Array.from({ length: L }, (_, i) => daily.get(lastYear(addDays(m0, i))) ?? 0);
  const lastYearFull = ly.reduce((a, b) => a + b, 0);
  const tgt = target ?? Math.round((lastYearFull * 1.42) / 1e5) * 1e5;
  let a = 0, b = 0;
  const cumLastYear = ly.map((v) => (a += v));
  const cum = Array.from({ length: L }, (_, i) => (i < elapsed ? (b += daily.get(addDays(m0, i)) ?? 0) : null));
  const cumTarget = cumLastYear.map((v, i) => (lastYearFull ? (tgt * v) / lastYearFull : (tgt * (i + 1)) / L));
  const mtd = cum[elapsed - 1] ?? 0;
  const mtdLastYear = cumLastYear[elapsed - 1] ?? 0;
  const mtdTarget = cumTarget[elapsed - 1] ?? 0;
  const rate = mtdLastYear > 0 ? mtd / mtdLastYear : 1;
  const projection = mtdLastYear > 0 ? mtd + (lastYearFull - mtdLastYear) * rate : (mtd / elapsed) * L;
  const cumProjection = cumLastYear.map((v, i) => (i < elapsed - 1 ? null : mtd + (v - mtdLastYear) * rate));
  return { days: L, elapsed, cum, cumLastYear, cumTarget, cumProjection, mtd, mtdLastYear, mtdTarget, target: tgt, projection, lastYearFull };
}

/** Haftanın günlerine göre tahsilat ağırlıkları (Pazar=0). Toplamı 7. */
export const COLLECTION_WEIGHTS = [0, 1.25, 1.2, 1.15, 1.2, 1.4, 0.8];

export type ForecastPoint = { date: Ymd; balance: number };

/**
 * 30 günlük nakit tahmini. Başlangıç bakiyesine her gün beklenen tahsilat eklenir
 * (günlük ortalama ciro × tahsilat oranı × haftanın günü ağırlığı) ve planlı hareketler işlenir.
 */
export function cashForecast(opts: {
  today: Ymd; start: number; avgDaily: number; items: { dueDate: Ymd; amount: number }[];
  days?: number; collectionRate?: number;
}): { points: ForecastPoint[]; min: ForecastPoint } {
  const { today, start, avgDaily, items, days = 30, collectionRate = 0.9 } = opts;
  const byDay = new Map<Ymd, number>();
  for (const it of items) byDay.set(it.dueDate, (byDay.get(it.dueDate) ?? 0) + it.amount);
  let bal = start;
  const points: ForecastPoint[] = [{ date: today, balance: bal }];
  for (let i = 1; i <= days; i++) {
    const d = addDays(today, i);
    bal += avgDaily * collectionRate * COLLECTION_WEIGHTS[weekday(d)];
    bal += byDay.get(d) ?? 0;
    points.push({ date: d, balance: bal });
  }
  const min = points.reduce((m, p) => (p.balance < m.balance ? p : m), points[0]);
  return { points, min };
}

/** Gün cinsinden alacak (DSO): toplam alacak / son 30 günün günlük ortalama cirosu. */
export function dso(receivables: number, sales30: number) {
  return sales30 > 0 ? Math.round(receivables / (sales30 / 30)) : 0;
}
