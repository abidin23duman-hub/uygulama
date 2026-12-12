import type { Channel } from "@/db/schema";

export type ImportRow = { date: string; channel: Channel; amount: number; customer?: string; product?: string; cost?: number };
export type ImportResult = { rows: ImportRow[]; errors: { line: number; reason: string }[] };

const CHANNELS: Record<string, Channel> = {
  zincir: "zincir", "zincir market": "zincir", "ulusal zincir": "zincir", "yerel zincir": "zincir",
  yerel: "yerel", "yerel market": "yerel", bakkal: "yerel", market: "yerel", "geleneksel kanal": "yerel",
  horeca: "horeca", "ho.re.ca": "horeca", otel: "horeca", restoran: "horeca", kafe: "horeca",
};

const norm = (s: unknown) => String(s ?? "").trim().toLocaleLowerCase("tr-TR").replace(/\s+/g, " ");

export function parseChannel(s: unknown): Channel | null {
  const k = norm(s);
  return CHANNELS[k] ?? CHANNELS[k.split(" ")[0]] ?? null;
}

/** Türkçe ("1.234,56") ve İngilizce ("1,234.56") yazımları ile sayıları kabul eder. */
export function parseAmount(v: unknown): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  let s = String(v ?? "").trim().replace(/[₺\sTLtl]/g, "");
  if (!s) return null;
  const lastComma = s.lastIndexOf(","), lastDot = s.lastIndexOf(".");
  if (lastComma > lastDot) s = s.replace(/\./g, "").replace(",", ".");           // 1.234,56
  else if (lastDot > lastComma && lastComma >= 0) s = s.replace(/,/g, "");        // 1,234.56
  else if (lastDot >= 0 && /^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ""); // 1.234.567
  else if (lastComma >= 0 && /^\d{1,3}(,\d{3})+$/.test(s)) s = s.replace(/,/g, "");
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** YYYY-AA-GG, GG.AA.YYYY, GG/AA/YYYY veya Excel tarih nesnesi. */
export function parseDate(v: unknown): string | null {
  if (v instanceof Date && !Number.isNaN(v.getTime())) return v.toISOString().slice(0, 10);
  const s = String(v ?? "").trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return valid(+m[1], +m[2], +m[3]);
  m = s.match(/^(\d{1,2})[./](\d{1,2})[./](\d{4})$/);
  if (m) return valid(+m[3], +m[2], +m[1]);
  return null;
}
function valid(y: number, mo: number, d: number) {
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return dt.toISOString().slice(0, 10);
}

const HEADERS: Record<string, keyof ImportRow> = {
  tarih: "date", date: "date", "fatura tarihi": "date",
  kanal: "channel", channel: "channel", "satış kanalı": "channel", "mağaza tipi": "channel",
  tutar: "amount", ciro: "amount", "net tutar": "amount", amount: "amount", "satış tutarı": "amount",
  müşteri: "customer", "cari": "customer", "cari adı": "customer", "müşteri adı": "customer", şube: "customer", "şube adı": "customer",
  ürün: "product", "stok adı": "product", "ürün adı": "product",
  maliyet: "cost", "satılan malın maliyeti": "cost",
};

/**
 * Başlık satırlı tabloyu (CSV veya Excel'den okunmuş) satış satırlarına çevirir.
 * Başlık yoksa sütun sırası tarih, kanal, tutar kabul edilir.
 */
export function rowsToSales(table: unknown[][], channelOf?: (v: unknown) => Channel | null): ImportResult {
  const out: ImportRow[] = [], errors: ImportResult["errors"] = [];
  if (!table.length) return { rows: out, errors: [{ line: 0, reason: "Dosya boş." }] };
  const head = table[0].map(norm);
  const mapped = head.map((h) => HEADERS[h]);
  const hasHeader = mapped.includes("date") && mapped.includes("amount");
  const cols: (keyof ImportRow | undefined)[] = hasHeader ? mapped : ["date", "channel", "amount"];
  const start = hasHeader ? 1 : 0;
  for (let i = start; i < table.length; i++) {
    const r = table[i];
    if (!r || r.every((c) => String(c ?? "").trim() === "")) continue;
    const rec: Record<string, unknown> = {};
    cols.forEach((k, j) => { if (k) rec[k] = r[j]; });
    const date = parseDate(rec.date), channel = channelOf?.(rec.channel) ?? parseChannel(rec.channel), amount = parseAmount(rec.amount);
    if (!date) { errors.push({ line: i + 1, reason: "Tarih okunamadı" }); continue; }
    if (!channel) { errors.push({ line: i + 1, reason: `Kanal tanınmadı: ${String(rec.channel ?? "")}` }); continue; }
    if (amount === null) { errors.push({ line: i + 1, reason: "Tutar okunamadı" }); continue; }
    const cost = rec.cost !== undefined ? parseAmount(rec.cost) ?? undefined : undefined;
    out.push({
      date, channel, amount, cost,
      customer: rec.customer ? String(rec.customer).trim() : undefined,
      product: rec.product ? String(rec.product).trim() : undefined,
    });
  }
  return { rows: out, errors };
}
