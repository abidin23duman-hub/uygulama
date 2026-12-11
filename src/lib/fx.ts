import { addDays, parseYmd, type Ymd } from "./dates";

export type FxRate = { code: string; buying: number; selling: number };
export const FX_CODES = ["USD", "EUR", "GBP"];

/** TCMB gösterge niteliğindeki kurlar XML'ini okur (today.xml veya arşiv dosyası). */
export function parseTcmbXml(xml: string): { date: Ymd; rates: FxRate[] } | null {
  const d = xml.match(/<Tarih_Date[^>]*\bTarih="(\d{2})\.(\d{2})\.(\d{4})"/);
  if (!d) return null;
  const date = `${d[3]}-${d[2]}-${d[1]}`;
  const rates: FxRate[] = [];
  for (const m of xml.matchAll(/<Currency\b[^>]*\bCurrencyCode="([A-Z]{3})"[^>]*>([\s\S]*?)<\/Currency>/g)) {
    const body = m[2];
    const unit = Number(body.match(/<Unit>(\d+)<\/Unit>/)?.[1] ?? 1) || 1;
    const buy = Number(body.match(/<ForexBuying>([\d.]+)<\/ForexBuying>/)?.[1]);
    const sell = Number(body.match(/<ForexSelling>([\d.]+)<\/ForexSelling>/)?.[1]);
    if (Number.isFinite(buy) && Number.isFinite(sell) && buy > 0 && sell > 0) rates.push({ code: m[1], buying: buy / unit, selling: sell / unit });
  }
  return { date, rates };
}

/** Bir günün kur dosyasının adresi. Hafta sonu ve resmi tatillerde dosya yoktur (404). */
export function tcmbUrl(day?: Ymd) {
  if (!day) return "https://www.tcmb.gov.tr/kurlar/today.xml";
  const d = parseYmd(day);
  const dd = String(d.getUTCDate()).padStart(2, "0"), mm = String(d.getUTCMonth() + 1).padStart(2, "0"), yyyy = d.getUTCFullYear();
  return `https://www.tcmb.gov.tr/kurlar/${yyyy}${mm}/${dd}${mm}${yyyy}.xml`;
}

export async function fetchTcmb(day?: Ymd, timeoutMs = 8000) {
  const res = await fetch(tcmbUrl(day), { signal: AbortSignal.timeout(timeoutMs), cache: "no-store" });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`TCMB HTTP ${res.status}`);
  return parseTcmbXml(await res.text());
}

/** Son `days` gün için iş günlerinin tarihleri (hafta sonları atlanır). */
export function businessDays(today: Ymd, days: number): Ymd[] {
  const out: Ymd[] = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = addDays(today, -i), w = parseYmd(d).getUTCDay();
    if (w !== 0 && w !== 6) out.push(d);
  }
  return out;
}
