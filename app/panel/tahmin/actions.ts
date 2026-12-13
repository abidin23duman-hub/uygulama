"use server";
import { canImport, requireCtx } from "@/lib/auth";
import { aiGate } from "@/lib/ai/config";
import { AiError, userMessage } from "@/lib/ai/client";
import { cached, forecastAdvice, store, type Advice } from "@/lib/ai/insights";
import { reserve } from "@/lib/ai/usage";
import { forecasts } from "@/lib/forecast-data";

export type AdviceResult = { ok: true; advice: Advice; at: string } | { ok: false; error: string };

export async function getAdvice(refresh = false): Promise<AdviceResult> {
  const ctx = await requireCtx();
  if (!aiGate(ctx.tenant, ctx.access).ok) return { ok: false, error: "Yapay zekâ önerileri bu pakette kapalı." };
  try {
    if (!refresh || !canImport(ctx.role)) {
      const c = await cached<Advice>(ctx.tenant.id, "tahmin");
      if (c) return { ok: true, advice: c.content, at: c.createdAt.toISOString() };
    }
    if (!(await reserve(ctx.tenant.id, "tahmin"))) throw new AiError("limit", "Bugünkü öneri yenileme sınırı doldu.");
    const advice = await forecastAdvice(ctx.tenant, await forecasts(ctx.tenant));
    const at = await store(ctx.tenant.id, "tahmin", advice);
    return { ok: true, advice, at: at.toISOString() };
  } catch (e) {
    return { ok: false, error: userMessage(e) };
  }
}
