import { AYLAR, GUNLER } from "./format";

/** Takvim günleriyle çalışırız: "YYYY-MM-DD" dizeleri, saat dilimi kaymasından etkilenmez. */
export type Ymd = string;

export function parseYmd(s: Ymd): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
export function toYmd(d: Date): Ymd {
  return d.toISOString().slice(0, 10);
}
export function addDays(s: Ymd, n: number): Ymd {
  const d = parseYmd(s);
  d.setUTCDate(d.getUTCDate() + n);
  return toYmd(d);
}
export function daysBetween(a: Ymd, b: Ymd): number {
  return Math.round((parseYmd(b).getTime() - parseYmd(a).getTime()) / 864e5);
}
export function weekday(s: Ymd): number {
  return parseYmd(s).getUTCDay();
}
export function monthStart(s: Ymd): Ymd {
  return s.slice(0, 8) + "01";
}
export function monthLength(s: Ymd): number {
  const d = parseYmd(s);
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
}
/** İş günü takvimi Türkiye saatine göre: bugünün tarihi Europe/Istanbul'da. */
export function todayTR(now = new Date()): Ymd {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul" }).format(now);
}
export function fmtDay(s: Ymd) {
  const d = parseYmd(s);
  return `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]}`;
}
export function fmtDayLong(s: Ymd) {
  const d = parseYmd(s);
  return `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} ${d.getUTCFullYear()} ${GUNLER[d.getUTCDay()]}`;
}
export function monthName(s: Ymd) {
  return AYLAR[parseYmd(s).getUTCMonth()];
}
