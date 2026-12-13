import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";
import type { BetaMessage, MessageCreateParamsNonStreaming } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { aiKey, aiModel, type AiFeature } from "./config";
import { addTokens } from "./usage";

let cached: Anthropic | undefined;

export function client() {
  const key = aiKey();
  if (!key) throw new AiError("key", "Yapay zekâ anahtarı tanımlı değil.");
  return (cached ??= new Anthropic({ apiKey: key, timeout: 110_000, maxRetries: 2 }));
}

export class AiError extends Error {
  constructor(public code: "key" | "limit" | "plan" | "refusal" | "api" | "auth" | "busy" | "input", message: string) { super(message); }
}

/** Kullanıcıya gösterilecek Türkçe hata mesajı. Ayrıntı yalnızca sunucu loguna yazılır. */
export function userMessage(e: unknown): string {
  if (e instanceof AiError) return e.message;
  if (e instanceof Anthropic.AuthenticationError || e instanceof Anthropic.PermissionDeniedError) {
    console.error("[yapay-zeka] anahtar reddedildi:", e.status);
    return "Yapay zekâ anahtarı geçersiz ya da yetkisiz. Yöneticinin ANTHROPIC_API_KEY değerini kontrol etmesi gerekiyor.";
  }
  if (e instanceof Anthropic.RateLimitError) return "Yapay zekâ servisi şu an yoğun. Bir dakika sonra tekrar deneyin.";
  if (e instanceof Anthropic.BadRequestError) {
    console.error("[yapay-zeka] istek reddedildi:", e.message);
    if (/credit|billing|balance/i.test(e.message)) return "Yapay zekâ hesabında kredi kalmamış. Yöneticinin Anthropic hesabına bakiye yüklemesi gerekiyor.";
    return "Yapay zekâ isteği işlenemedi. Lütfen tekrar deneyin.";
  }
  if (e instanceof Anthropic.APIConnectionTimeoutError) return "Yapay zekâ zamanında cevap veremedi. Sorunuzu daraltıp tekrar deneyin.";
  if (e instanceof Anthropic.APIError) {
    console.error("[yapay-zeka] API hatası:", e.status, e.message);
    return "Yapay zekâ servisine ulaşılamadı. Biraz sonra tekrar deneyin.";
  }
  console.error("[yapay-zeka] beklenmeyen hata:", e);
  return "Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.";
}

type Params = Omit<MessageCreateParamsNonStreaming, "model" | "betas" | "fallbacks">;

/**
 * Tek bir Claude isteği. Modelin güvenlik nedeniyle reddettiği isteklerde sunucu tarafı
 * yedek modele geçilir (fallbacks: "default"). Token kullanımı firmaya yazılır.
 */
export async function create(tid: string, feature: AiFeature, params: Params): Promise<BetaMessage> {
  const res = await client().beta.messages.create({
    ...params,
    model: aiModel(),
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
  });
  const u = res.usage;
  const input = (u.input_tokens ?? 0) + (u.cache_read_input_tokens ?? 0) + (u.cache_creation_input_tokens ?? 0);
  await addTokens(tid, feature, input, u.output_tokens ?? 0).catch((e) => console.error("[yapay-zeka] kullanım yazılamadı", e));
  if (res.stop_reason === "refusal") throw new AiError("refusal", "Bu istek yapay zekâ tarafından yanıtlanamadı. Farklı bir şekilde sormayı deneyin.");
  return res;
}

export const textOf = (m: BetaMessage) => m.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("").trim();

/** Yapılandırılmış (JSON şemalı) cevap: çıktı şemaya uymazsa hata verir. */
export async function createJson<T>(tid: string, feature: AiFeature, schema: z.ZodType<T>, params: Omit<Params, "output_config"> & { effort?: "low" | "medium" | "high" }): Promise<T> {
  const { effort = "low", ...rest } = params;
  const res = await create(tid, feature, { ...rest, output_config: { effort, format: betaZodOutputFormat(schema) } });
  if (res.stop_reason === "max_tokens") throw new AiError("api", "Cevap yarıda kesildi. Lütfen tekrar deneyin.");
  try {
    return schema.parse(JSON.parse(textOf(res)));
  } catch (e) {
    console.error("[yapay-zeka] JSON cevabı okunamadı", e);
    throw new AiError("api", "Yapay zekâ cevabı okunamadı. Lütfen tekrar deneyin.");
  }
}
