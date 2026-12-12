"use server";
import { revalidatePath } from "next/cache";
import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { demoRequests } from "@/db/schema";
import { requireCtx } from "@/lib/auth";
import { isAdminEmail } from "@/lib/demo-request";

export async function toggleDemoStatus(form: FormData) {
  const ctx = await requireCtx({ allowLocked: true });
  if (!isAdminEmail(ctx.user.email)) return;
  const id = Number(form.get("id"));
  if (!Number.isInteger(id)) return;
  await db.update(demoRequests).set({ status: sql`case when ${demoRequests.status} = 'yeni' then 'gorusuldu' else 'yeni' end` }).where(eq(demoRequests.id, id));
  revalidatePath("/panel/talepler");
}
