/**
 * Yapay zekâ ayarları (saf fonksiyonlar, testlerde kullanılabilir).
 *
 * Ortam değişkenleri:
 * - ANTHROPIC_API_KEY: yoksa yapay zekâ özellikleri kapalıdır, ekranlarda bilgi mesajı görünür.
 * - AI_MODEL: kullanılacak Claude modeli (varsayılan claude-opus-5-5).
 * - AI_DAILY_LIMIT: firma başına günlük soru sınırı (varsayılan 60). Diğer özelliklerin sınırları aşağıda.
 */
export const AI_FEATURES = ["soru", "yorum", "tahmin", "belge"] as const;
export type AiFeature = (typeof AI_FEATURES)[number];

type Env = Record<string, string | undefined>;

const clean = (v: string | undefined) => (v ?? "").trim().replace(/^['"]|['"]$/g, "").trim();

export const aiKey = (env: Env = process.env) => clean(env.ANTHROPIC_API_KEY) || null;
export const aiEnabled = (env: Env = process.env) => !!aiKey(env);
export const aiModel = (env: Env = process.env) => clean(env.AI_MODEL) || "claude-opus-5-5";

const num = (v: string | undefined, d: number) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.floor(n) : d; };

/** Firma başına günlük istek sınırı. 0 = sınırsız. */
export function dailyLimit(f: AiFeature, env: Env = process.env) {
  switch (f) {
    case "soru": return num(env.AI_DAILY_LIMIT, 60);
    case "yorum": return num(env.AI_DAILY_LIMIT_YORUM, 6);
    case "tahmin": return num(env.AI_DAILY_LIMIT_TAHMIN, 6);
    case "belge": return num(env.AI_DAILY_LIMIT_BELGE, 100);
  }
}

/** Yapay zekâ özellikleri Profesyonel ve Kurumsal planlarda, ayrıca deneme süresince açıktır. */
export const AI_PLANS = ["profesyonel", "kurumsal"];
export function aiPlanOk(t: { plan: string }, access: { state: string }) {
  return access.state === "trial" || AI_PLANS.includes(t.plan);
}

export type AiGate = { ok: true } | { ok: false; reason: "key" | "plan" };
export function aiGate(t: { plan: string }, access: { state: string }, env: Env = process.env): AiGate {
  if (!aiPlanOk(t, access)) return { ok: false, reason: "plan" };
  if (!aiEnabled(env)) return { ok: false, reason: "key" };
  return { ok: true };
}
