"use server";
import { requireCtx } from "@/lib/auth";
import { aiGate } from "@/lib/ai/config";
import { ask, type Turn } from "@/lib/ai/ask";
import { AiError, userMessage } from "@/lib/ai/client";
import { reserve } from "@/lib/ai/usage";

export type AskResult = { ok: true; answer: string } | { ok: false; error: string };

export async function askQuestion(question: string, history: Turn[]): Promise<AskResult> {
  const ctx = await requireCtx();
  const gate = aiGate(ctx.tenant, ctx.access);
  if (!gate.ok) return { ok: false, error: gate.reason === "plan" ? "Asistan Profesyonel ve Kurumsal paketlerde kullanılabilir." : "Yapay zekâ özellikleri henüz etkinleştirilmedi." };
  const q = String(question ?? "").trim();
  if (q.length < 3) return { ok: false, error: "Lütfen bir soru yazın." };
  if (q.length > 1000) return { ok: false, error: "Soru en fazla 1000 karakter olabilir." };
  const hist = Array.isArray(history) ? history.filter((h) => h && typeof h.q === "string" && typeof h.a === "string").slice(-4) : [];
  try {
    if (!(await reserve(ctx.tenant.id, "soru"))) throw new AiError("limit", "Firmanızın bugünkü soru sınırı doldu. Yarın tekrar deneyebilirsiniz.");
    return { ok: true, answer: await ask(ctx.tenant, q, hist) };
  } catch (e) {
    return { ok: false, error: userMessage(e) };
  }
}
