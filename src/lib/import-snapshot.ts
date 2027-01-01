import type { Channel } from "@/db/schema";
import { parseAmount, parseChannel, parseDate } from "./import";

/** Alacak ve stok dosyaları o anki durumun tamamıdır; tek hatalı satırda dosya reddedilir (eksik veri yazılmaz). */
type Errors = { line: number; reason: string }[];
export type Aging = { d0_30: number; d31_60: number; d61_90: number; d90: number };
export type Receivable = Aging & { customer: string; channel?: Channel };
export type StockRow = { product: string; lot: string; expiry: string; qty: number; value: number };

const norm = (s: unknown) => String(s ?? "").trim().toLocaleLowerCase("tr-TR").replace(/[()]/g, "").replace(/\s*[-–]\s*/g, "-").replace(/\s+/g, " ");
const text = (v: unknown) => String(v ?? "").trim();
const blank = (r: unknown[]) => !r || r.every((c) => text(c) === "");
const isTotal = (name: string) => /^(genel |ara )?toplam\b/.test(norm(name));

function columns<K extends string>(head: unknown[], aliases: Record<K, string[]>) {
  const names = head.map(norm);
  const at = {} as Record<K, number>;
  for (const k of Object.keys(aliases) as K[]) at[k] = names.findIndex((n) => aliases[k].includes(n));
  return at;
}

export function rowsToReceivables(table: unknown[][], today: string, channelOf?: (v: unknown) => Channel | null) {
  const errors: Errors = [];
  const at = columns(table[0] ?? [], {
    customer: ["müşteri", "müşteri adı", "cari", "cari adı", "cari ünvanı", "cari unvanı", "ünvan", "unvan"],
    channel: ["kanal", "satış kanalı", "mağaza tipi"],
    d0_30: ["0-30", "0-30 gün"], d31_60: ["31-60", "31-60 gün"], d61_90: ["61-90", "61-90 gün"], d90: ["90+", "90+ gün", "90 gün üzeri", "91+"],
    date: ["tarih", "fatura tarihi", "belge tarihi"],
    amount: ["tutar", "kalan tutar", "açık tutar", "bakiye"],
  });
  const buckets = (["d0_30", "d31_60", "d61_90", "d90"] as const).filter((k) => at[k] >= 0);
  const byDate = !buckets.length && at.date >= 0 && at.amount >= 0;
  if (at.customer < 0 || (buckets.length !== 4 && !byDate)) {
    return { rows: [] as Receivable[], errors: [{ line: 1, reason: "Başlıklar tanınmadı. Gerekli: müşteri ile 0-30, 31-60, 61-90, 90+ sütunlarının dördü ya da müşteri, fatura tarihi, kalan tutar." }] };
  }
  const now = Date.parse(today);
  const out = new Map<string, Receivable>();
  table.slice(1).forEach((r, i) => {
    if (blank(r)) return;
    const line = i + 2, customer = text(r[at.customer]);
    if (isTotal(customer) || (!customer && r.some((c) => isTotal(text(c))))) return;
    if (!customer) return void errors.push({ line, reason: "Müşteri adı boş" });
    const rec = out.get(customer) ?? { customer, d0_30: 0, d31_60: 0, d61_90: 0, d90: 0 };
    if (at.channel >= 0) rec.channel = channelOf?.(r[at.channel]) ?? parseChannel(r[at.channel]) ?? rec.channel;
    if (byDate) {
      const date = parseDate(r[at.date]), amount = parseAmount(r[at.amount]);
      if (!date) return void errors.push({ line, reason: "Tarih okunamadı" });
      if (amount === null) return void errors.push({ line, reason: "Tutar okunamadı" });
      const age = Math.floor((now - Date.parse(date)) / 864e5);
      rec[age <= 30 ? "d0_30" : age <= 60 ? "d31_60" : age <= 90 ? "d61_90" : "d90"] += amount;
    } else {
      for (const k of buckets) {
        const amount = text(r[at[k]]) === "" || text(r[at[k]]) === "-" ? 0 : parseAmount(r[at[k]]);
        if (amount === null) return void errors.push({ line, reason: "Tutar okunamadı" });
        rec[k] += amount;
      }
    }
    out.set(customer, rec);
  });
  return { rows: [...out.values()], errors };
}

export function rowsToStock(table: unknown[][]) {
  const errors: Errors = [], out: StockRow[] = [];
  const at = columns(table[0] ?? [], {
    product: ["ürün", "ürün adı", "stok adı", "malzeme adı"],
    lot: ["parti", "parti no", "lot", "lot no"],
    expiry: ["skt", "son kullanma tarihi", "son tüketim tarihi", "tett", "miat"],
    qty: ["miktar", "adet", "stok miktarı"],
    value: ["tutar", "stok tutarı", "stok değeri", "maliyet tutarı"],
    unit: ["birim maliyet", "birim maliyeti"],
  });
  if (at.product < 0 || at.expiry < 0 || at.qty < 0 || (at.value < 0 && at.unit < 0)) {
    return { rows: out, errors: [{ line: 1, reason: "Başlıklar tanınmadı. Gerekli: ürün, son kullanma tarihi, miktar ve tutar (ya da birim maliyet)." }] };
  }
  table.slice(1).forEach((r, i) => {
    if (blank(r)) return;
    const line = i + 2, product = text(r[at.product]);
    if (isTotal(product) || (!product && r.some((c) => isTotal(text(c))))) return;
    if (!product) return void errors.push({ line, reason: "Ürün adı boş" });
    const expiry = parseDate(r[at.expiry]), qty = parseAmount(r[at.qty]);
    if (!expiry) return void errors.push({ line, reason: "Son kullanma tarihi okunamadı" });
    if (qty === null || Math.abs(qty) > 2e9) return void errors.push({ line, reason: "Miktar okunamadı" });
    const value = at.value >= 0 ? parseAmount(r[at.value]) : (parseAmount(r[at.unit]) ?? NaN) * qty;
    if (value === null || !Number.isFinite(value)) return void errors.push({ line, reason: "Tutar okunamadı" });
    out.push({ product, lot: at.lot >= 0 && text(r[at.lot]) ? text(r[at.lot]) : "-", expiry, qty: Math.round(qty), value });
  });
  return { rows: out, errors };
}
