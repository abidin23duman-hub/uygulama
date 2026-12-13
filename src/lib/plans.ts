/**
 * Abonelik planları. Fiyatlar henüz kesinleşmediği için ortam değişkeniyle değiştirilebilir:
 * PLAN_BASLANGIC_TL, PLAN_PROFESYONEL_TL, PLAN_KURUMSAL_TL (aylık, KDV hariç), TRIAL_DAYS.
 * iyzico'daki ödeme planı referans kodları: IYZICO_PLAN_BASLANGIC, IYZICO_PLAN_PROFESYONEL, IYZICO_PLAN_KURUMSAL
 * (scripts/iyzico-kurulum.ts bunları oluşturup yazdırır).
 */
export const PLAN_IDS = ["baslangic", "profesyonel", "kurumsal"] as const;
export type PlanId = (typeof PLAN_IDS)[number];

const num = (v: string | undefined, d: number) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : d; };

export type Plan = { id: PlanId; name: string; price: number; note?: string; features: string[] };

export function plans(env: Record<string, string | undefined> = process.env): Plan[] {
  return [
    { id: "baslangic", name: "Başlangıç", price: num(env.PLAN_BASLANGIC_TL, 2500), features: ["Günün özeti, satış, finans, stok", "Excel / CSV ile veri yükleme", "3 kullanıcıya kadar"] },
    { id: "profesyonel", name: "Profesyonel", price: num(env.PLAN_PROFESYONEL_TL, 6000), features: ["Başlangıç'taki her şey", "Logo, Mikro, Netsis bağlantısı", "Piyasa ekranı ve saha personeli", "Yapay zekâ: asistan, günlük yorum, akıllı tahmin, belge okuma", "15 kullanıcıya kadar"] },
    { id: "kurumsal", name: "Kurumsal", price: num(env.PLAN_KURUMSAL_TL, 12000), note: "Çok firmalı yapılarda fiyat teklifle belirlenir", features: ["Profesyonel'deki her şey", "Birden çok firma ve şube", "Sınırsız kullanıcı", "Kurulum ve öncelikli destek"] },
  ];
}

export const planOf = (id: string | null | undefined, env?: Record<string, string | undefined>) => plans(env).find((p) => p.id === id) ?? plans(env)[0];
export const trialDays = (env: Record<string, string | undefined> = process.env) => Math.round(num(env.TRIAL_DAYS, 14));
export const iyzicoPlanRef = (id: PlanId, env: Record<string, string | undefined> = process.env) => env[`IYZICO_PLAN_${id.toUpperCase()}`] || null;
