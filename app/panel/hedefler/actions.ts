"use server";
import { and, eq, inArray } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema as s } from "@/db";
import { canImport, requireCtx } from "@/lib/auth";
import { parseAmount } from "@/lib/import";

export type TargetState = { ok?: string; error?: string };

export async function saveTargets(_: TargetState, form: FormData): Promise<TargetState> {
  const ctx = await requireCtx();
  if (!canImport(ctx.role)) return { error: "Hedef girmek için yönetici yetkisi gerekir." };
  const set: { month: string; amount: number }[] = [], clear: string[] = [];
  for (const [k, v] of form.entries()) {
    const m = k.match(/^t_(\d{4}-\d{2})$/);
    if (!m) continue;
    const raw = String(v).trim();
    if (!raw) { clear.push(m[1]); continue; }
    const n = parseAmount(raw);
    if (n === null || n < 0) return { error: `${m[1]} için tutar okunamadı: ${raw}` };
    set.push({ month: m[1], amount: Math.round(n) });
  }
  await db.transaction(async (tx) => {
    if (clear.length) await tx.delete(s.targets).where(and(eq(s.targets.tenantId, ctx.tenant.id), inArray(s.targets.month, clear)));
    for (const t of set) {
      await tx.insert(s.targets).values({ tenantId: ctx.tenant.id, month: t.month, amount: t.amount })
        .onConflictDoUpdate({ target: [s.targets.tenantId, s.targets.month], set: { amount: t.amount } });
    }
  });
  revalidatePath("/panel", "layout");
  return { ok: `${set.length} ayın hedefi kaydedildi.` };
}
