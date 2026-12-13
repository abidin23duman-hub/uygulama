import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { todayTR } from "../dates";
import { dailyLimit, type AiFeature } from "./config";

/**
 * Günlük sınırı kontrol eder ve isteği sayar. Sınır aşıldıysa false döner.
 * Sayım isteğin başında yapılır; böylece aynı anda gelen istekler sınırı aşamaz.
 */
export async function reserve(tid: string, feature: AiFeature): Promise<boolean> {
  const day = todayTR(), limit = dailyLimit(feature);
  const [row] = await db.insert(s.aiUsage).values({ tenantId: tid, day, feature, requests: 1 })
    .onConflictDoUpdate({
      target: [s.aiUsage.tenantId, s.aiUsage.day, s.aiUsage.feature],
      set: { requests: sql`${s.aiUsage.requests} + 1` },
      ...(limit > 0 ? { setWhere: sql`${s.aiUsage.requests} < ${limit}` } : {}),
    })
    .returning({ requests: s.aiUsage.requests });
  return !!row;
}

export async function addTokens(tid: string, feature: AiFeature, input: number, output: number) {
  await db.update(s.aiUsage)
    .set({ inputTokens: sql`${s.aiUsage.inputTokens} + ${input}`, outputTokens: sql`${s.aiUsage.outputTokens} + ${output}` })
    .where(and(eq(s.aiUsage.tenantId, tid), eq(s.aiUsage.day, todayTR()), eq(s.aiUsage.feature, feature)));
}

export async function usedToday(tid: string, feature: AiFeature) {
  const r = await db.query.aiUsage.findFirst({ where: and(eq(s.aiUsage.tenantId, tid), eq(s.aiUsage.day, todayTR()), eq(s.aiUsage.feature, feature)) });
  return r?.requests ?? 0;
}
