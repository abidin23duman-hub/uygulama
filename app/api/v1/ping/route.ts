import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { connectorFromRequest, json } from "@/lib/connector-auth";

/** Bağlayıcının kurulum testi: anahtar geçerliyse firma adını döner. */
export async function GET(req: Request) {
  const c = await connectorFromRequest(req);
  if (!c) return json({ error: "Geçersiz API anahtarı" }, 401);
  const t = await db.query.tenants.findFirst({ where: eq(s.tenants.id, c.tenantId) });
  return json({ ok: true, tenant: t?.name, connector: c.name, erp: c.erp });
}
