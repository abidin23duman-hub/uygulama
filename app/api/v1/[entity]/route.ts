import { ZodError } from "zod";
import { revalidatePath } from "next/cache";
import { ENTITIES, ingest, type Entity } from "@/lib/ingest";
import { connectorFromRequest, json, logRun } from "@/lib/connector-auth";

/** Bağlayıcı ajanından veri alır: POST /api/v1/{products|customers|sales|cash_accounts} */
export async function POST(req: Request, ctx: { params: Promise<{ entity: string }> }) {
  const { entity } = await ctx.params;
  if (!ENTITIES.includes(entity as Entity)) return json({ error: "Bilinmeyen veri türü" }, 404);
  const c = await connectorFromRequest(req);
  if (!c) return json({ error: "Geçersiz API anahtarı" }, 401);
  let body: unknown;
  try { body = await req.json(); } catch { return json({ error: "Gövde JSON değil" }, 400); }
  try {
    const rows = await ingest(c.tenantId, entity as Entity, body);
    await logRun(c, entity, rows, true);
    revalidatePath("/panel", "layout");
    return json({ ok: true, rows });
  } catch (e) {
    const msg = e instanceof ZodError ? "Doğrulama hatası: " + e.issues.slice(0, 5).map((i) => `${i.path.join(".")} ${i.message}`).join("; ") : "Kaydedilemedi";
    if (!(e instanceof ZodError)) console.error("ingest", entity, e);
    await logRun(c, entity, 0, false, msg);
    return json({ error: msg }, e instanceof ZodError ? 422 : 500);
  }
}
