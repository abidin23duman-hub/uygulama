"use server";
import { canImport, requireCtx } from "@/lib/auth";
import { aiGate } from "@/lib/ai/config";
import { AiError, userMessage } from "@/lib/ai/client";
import { cached, dailyComment, store, type Comment } from "@/lib/ai/insights";
import { reserve } from "@/lib/ai/usage";

export type CommentResult = { ok: true; comment: Comment; at: string } | { ok: false; error: string };

/**
 * Günün yorumunu döner; bugün üretilmişse kayıttan, değilse yeniden üretir.
 * refresh: yönetici yeni veriden sonra yorumu yeniletebilir (günlük sınır: AI_DAILY_LIMIT_YORUM).
 */
export async function getComment(refresh = false): Promise<CommentResult> {
  const ctx = await requireCtx();
  const gate = aiGate(ctx.tenant, ctx.access);
  if (!gate.ok) return { ok: false, error: "Yapay zekâ yorumu bu pakette kapalı." };
  try {
    if (!refresh || !canImport(ctx.role)) {
      const c = await cached<Comment>(ctx.tenant.id, "yorum");
      if (c) return { ok: true, comment: c.content, at: c.createdAt.toISOString() };
    }
    if (!(await reserve(ctx.tenant.id, "yorum"))) throw new AiError("limit", "Bugünkü yorum yenileme sınırı doldu.");
    const comment = await dailyComment(ctx.tenant);
    if (!comment) return { ok: false, error: "Yorum için yeterli satış verisi yok." };
    const at = await store(ctx.tenant.id, "yorum", comment);
    return { ok: true, comment, at: at.toISOString() };
  } catch (e) {
    return { ok: false, error: userMessage(e) };
  }
}
