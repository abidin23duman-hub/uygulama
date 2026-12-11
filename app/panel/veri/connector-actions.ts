"use server";
import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { canImport, requireCtx } from "@/lib/auth";
import { newApiKey } from "@/lib/apikey";

export type ConnectorState = { error?: string; key?: string; name?: string };

const Create = z.object({
  erp: z.enum(["logo", "mikro", "netsis"]),
  name: z.string().trim().min(2, "Bağlantıya bir ad verin").max(80),
  firma: z.string().trim().max(10).optional(),
  donem: z.string().trim().max(10).optional(),
});

export async function createConnector(_: ConnectorState, form: FormData): Promise<ConnectorState> {
  const ctx = await requireCtx();
  if (!canImport(ctx.role)) return { error: "Bağlantı eklemek için yönetici yetkisi gerekir." };
  const p = Create.safeParse(Object.fromEntries(form));
  if (!p.success) return { error: p.error.issues[0].message };
  const { erp, name, firma, donem } = p.data;
  if (erp === "logo" && (!/^\d{1,3}$/.test(firma ?? "") || !/^\d{1,2}$/.test(donem ?? ""))) return { error: "Logo için firma numarası (ör. 1) ve dönem numarası (ör. 1) gerekli." };
  const k = newApiKey();
  const settings: Record<string, string> = {};
  if (erp === "logo") { settings.firma = firma!.padStart(3, "0"); settings.donem = donem!.padStart(2, "0"); }
  await db.insert(s.connectors).values({ tenantId: ctx.tenant.id, erp, name, settings, keyPrefix: k.prefix, keyHash: k.hash });
  revalidatePath("/panel/veri");
  return { key: k.key, name };
}

export async function rotateKey(_: ConnectorState, form: FormData): Promise<ConnectorState> {
  const ctx = await requireCtx();
  if (!canImport(ctx.role)) return { error: "Yetkiniz yok." };
  const id = String(form.get("id") ?? "");
  const k = newApiKey();
  const r = await db.update(s.connectors).set({ keyPrefix: k.prefix, keyHash: k.hash }).where(and(eq(s.connectors.id, id), eq(s.connectors.tenantId, ctx.tenant.id))).returning({ name: s.connectors.name });
  if (!r.length) return { error: "Bağlantı bulunamadı." };
  revalidatePath("/panel/veri");
  return { key: k.key, name: r[0].name };
}

export async function deleteConnector(form: FormData) {
  const ctx = await requireCtx();
  if (!canImport(ctx.role)) return;
  await db.delete(s.connectors).where(and(eq(s.connectors.id, String(form.get("id") ?? "")), eq(s.connectors.tenantId, ctx.tenant.id)));
  revalidatePath("/panel/veri");
}
