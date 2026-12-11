const nf0 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 0 });
const nf1 = new Intl.NumberFormat("tr-TR", { maximumFractionDigits: 1, minimumFractionDigits: 1 });
const NB = " ";

export const AYLAR = ["Ocak", "Şubat", "Mart", "Nisan", "Mayıs", "Haziran", "Temmuz", "Ağustos", "Eylül", "Ekim", "Kasım", "Aralık"];
export const GUNLER = ["Pazar", "Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi"];

/** 1234567 → "1.234.567 ₺" */
export const tl = (v: number) => nf0.format(Math.round(v)) + NB + "₺";
/** 1234567 → "1,2 mn ₺", 45000 → "45 bin ₺" */
export function tlc(v: number) {
  const a = Math.abs(v);
  if (a >= 1e6) return nf1.format(v / 1e6) + NB + "mn" + NB + "₺";
  if (a >= 1e4) return nf0.format(v / 1e3) + NB + "bin" + NB + "₺";
  return nf0.format(v) + NB + "₺";
}
/** Eksen etiketi: "12,5 mn", "450 bin" */
export function axis(v: number) {
  const a = Math.abs(v);
  if (a >= 1e6) return nf1.format(v / 1e6) + " mn";
  if (a >= 1e3) return nf0.format(v / 1e3) + " bin";
  return nf0.format(v);
}
/** 0.123 → "%12,3" */
export const pct = (v: number) => "%" + nf1.format(v * 100);
/** 0.123 → "+%12,3", -0.05 → "−%5,0" */
export const delta = (v: number) => (v < 0 ? "−" : "+") + "%" + nf1.format(Math.abs(v * 100));
export const int = (v: number) => nf0.format(v);
