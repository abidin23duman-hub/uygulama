import { parseAmount, parseDate } from "./import";

export type ProductRef = { id: string; name: string; code: string | null };
export type CompetitorRow = { productId: string; competitor: string; store?: string; price: number; observedOn: string };

const norm = (s: unknown) => String(s ?? "").trim().toLocaleLowerCase("tr-TR").replace(/\s+/g, " ");
const HEAD: Record<string, keyof CompetitorRow | "product"> = {
  tarih: "observedOn", ürün: "product", "ürün adı": "product", "stok kodu": "product", "ürün kodu": "product",
  rakip: "competitor", marka: "competitor", "rakip firma": "competitor",
  market: "store", mağaza: "store", müşteri: "store", nokta: "store", bayi: "store", eczane: "store", kurum: "store", servis: "store", bölge: "store", şube: "store", "rakip mağaza": "store",
  fiyat: "price", "raf fiyatı": "price", "teklif fiyatı": "price",
};

/** Rakip fiyat tablosunu okur. Ürün, stok kodu veya ürün adıyla eşleştirilir. */
export function rowsToCompetitorPrices(table: unknown[][], products: ProductRef[], today: string) {
  const byKey = new Map<string, string>();
  for (const p of products) {
    byKey.set(norm(p.name), p.id);
    if (p.code) byKey.set(norm(p.code), p.id);
  }
  const rows: CompetitorRow[] = [], errors: { line: number; reason: string }[] = [];
  if (!table.length) return { rows, errors };
  const cols = table[0].map((h) => HEAD[norm(h)]);
  if (!cols.includes("product") || !cols.includes("price") || !cols.includes("competitor")) {
    return { rows, errors: [{ line: 1, reason: "Başlık satırında en az ürün, rakip ve fiyat sütunları olmalı" }] };
  }
  for (let i = 1; i < table.length; i++) {
    const r = table[i];
    if (!r || r.every((c) => String(c ?? "").trim() === "")) continue;
    const rec: Record<string, unknown> = {};
    cols.forEach((k, j) => { if (k) rec[k] = r[j]; });
    const pid = byKey.get(norm(rec.product));
    const price = parseAmount(rec.price);
    const date = rec.observedOn ? parseDate(rec.observedOn) : today;
    const comp = String(rec.competitor ?? "").trim();
    if (!pid) { errors.push({ line: i + 1, reason: `Ürün bulunamadı: ${String(rec.product ?? "")}` }); continue; }
    if (!comp) { errors.push({ line: i + 1, reason: "Rakip adı boş" }); continue; }
    if (price === null || price <= 0) { errors.push({ line: i + 1, reason: "Fiyat okunamadı" }); continue; }
    if (!date || date > today) { errors.push({ line: i + 1, reason: "Tarih okunamadı veya ileri tarihli" }); continue; }
    rows.push({ productId: pid, competitor: comp.slice(0, 120), store: String(rec.store ?? "").trim().slice(0, 120) || undefined, price, observedOn: date });
  }
  return { rows, errors };
}

export type PurchaseLine = { date: string; productId: string | null; supplier: string; qty: number; amount: number };
export type PriceChange = { productId: string; supplier: string; lastDate: string; last: number; prevDate: string; prev: number; change: number };

/**
 * Ürün başına son alış birim fiyatını bir önceki farklı tarihteki alış fiyatıyla karşılaştırır.
 * Aynı gündeki birden çok fatura satırı ağırlıklı ortalamayla birleştirilir.
 */
export function supplierPriceChanges(lines: PurchaseLine[]): PriceChange[] {
  const by = new Map<string, Map<string, { qty: number; amount: number; supplier: string }>>();
  for (const l of lines) {
    if (!l.productId || l.qty <= 0 || l.amount <= 0) continue;
    const days = by.get(l.productId) ?? new Map();
    const d = days.get(l.date) ?? { qty: 0, amount: 0, supplier: l.supplier };
    d.qty += l.qty; d.amount += l.amount; d.supplier = l.supplier;
    days.set(l.date, d);
    by.set(l.productId, days);
  }
  const out: PriceChange[] = [];
  for (const [productId, days] of by) {
    const sorted = [...days.entries()].sort((a, b) => (a[0] < b[0] ? 1 : -1));
    if (sorted.length < 2) continue;
    const [lastDate, l] = sorted[0], [prevDate, p] = sorted[1];
    const last = l.amount / l.qty, prev = p.amount / p.qty;
    out.push({ productId, supplier: l.supplier, lastDate, last, prevDate, prev, change: last / prev - 1 });
  }
  return out.sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
}
