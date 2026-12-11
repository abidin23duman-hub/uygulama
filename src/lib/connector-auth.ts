import "server-only";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { hashKey } from "./apikey";

/** Authorization: Bearer psk_... başlığından bağlayıcıyı bulur. */
export async function connectorFromRequest(req: Request) {
  const h = req.headers.get("authorization") ?? "";
  const m = h.match(/^Bearer\s+(psk_[A-Za-z0-9_-]{20,})$/);
  if (!m) return null;
  const c = await db.query.connectors.findFirst({ where: eq(s.connectors.keyHash, hashKey(m[1])) });
  if (!c) return null;
  await db.update(s.connectors).set({ lastSeenAt: new Date() }).where(eq(s.connectors.id, c.id));
  return c;
}

export async function logRun(c: { id: string; tenantId: string }, entity: string, rows: number, ok: boolean, message?: string) {
  await db.insert(s.syncRuns).values({ tenantId: c.tenantId, connectorId: c.id, entity, rows, ok, message: message?.slice(0, 1000) });
  await db.update(s.connectors).set(ok ? { lastSyncAt: new Date(), lastError: null } : { lastError: message?.slice(0, 1000) ?? "Hata" }).where(eq(s.connectors.id, c.id));
}

export const json = (data: unknown, status = 200) => Response.json(data, { status });
