// Bağlayıcının ERP'den bağımsız, test edilebilir yardımcıları.

export const CHANNELS = ["zincir", "yerel", "horeca"];

/** ERP'deki grup/özel kodu Pusula kanalına çevirir. Eşleşme yoksa varsayılan kanal. */
export function mapChannel(group, map = {}, fallback = "yerel") {
  const k = String(group ?? "").trim().toLocaleUpperCase("tr-TR");
  if (k && map[k] && CHANNELS.includes(map[k])) return map[k];
  for (const [key, ch] of Object.entries(map)) {
    if (k && key && k.startsWith(key.toLocaleUpperCase("tr-TR")) && CHANNELS.includes(ch)) return ch;
  }
  return CHANNELS.includes(fallback) ? fallback : "yerel";
}

export function ymd(d) {
  if (d instanceof Date) {
    // mssql tarihleri UTC gece yarısı olarak döner
    return d.toISOString().slice(0, 10);
  }
  return String(d).slice(0, 10);
}

export function addDays(s, n) {
  const d = new Date(s + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/**
 * Cari bakiyeyi vadesine göre kovalara dağıtır. ERP'lerde açık kalem eşleştirmesi her zaman
 * tutulmadığı için, ödemelerin en eski borçları kapattığı varsayılır (FIFO):
 * kalan bakiye en yeni borç kayıtlarından geriye doğru dağıtılır.
 * debits: [{ date: 'YYYY-AA-GG', amount }] (yalnızca borç hareketleri)
 */
export function agingFromBalance(balance, debits, today) {
  const out = { d0_30: 0, d31_60: 0, d61_90: 0, d90: 0 };
  let left = Math.max(0, Number(balance) || 0);
  const sorted = [...debits].sort((a, b) => (a.date < b.date ? 1 : -1));
  for (const d of sorted) {
    if (left <= 0) break;
    const take = Math.min(left, Math.max(0, Number(d.amount) || 0));
    const age = Math.round((Date.parse(today + "T00:00:00Z") - Date.parse(d.date + "T00:00:00Z")) / 864e5);
    const k = age <= 30 ? "d0_30" : age <= 60 ? "d31_60" : age <= 90 ? "d61_90" : "d90";
    out[k] += take;
    left -= take;
  }
  out.d90 += left; // eski devirden kalan kısım
  for (const k of Object.keys(out)) out[k] = Math.round(out[k] * 100) / 100;
  return out;
}

/** [from, to] aralığını en fazla `days` günlük parçalara böler. */
export function windows(from, to, days = 31) {
  const out = [];
  let a = from;
  while (a <= to) {
    const b = addDays(a, days - 1) < to ? addDays(a, days - 1) : to;
    out.push([a, b]);
    a = addDays(b, 1);
  }
  return out;
}

export function chunk(arr, n) {
  const out = [];
  for (let i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
  return out;
}

export function round2(v) {
  return Math.round((Number(v) || 0) * 100) / 100;
}
