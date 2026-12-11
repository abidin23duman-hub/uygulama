import { z } from "zod";
import { connectorFromRequest, json, logRun } from "@/lib/connector-auth";

const Body = z.object({ ok: z.boolean(), step: z.string().max(50), message: z.string().max(1000).optional() });

/** Ajan, ERP tarafında oluşan hataları (bağlantı, sorgu) buraya bildirir; ekranda görünür. */
export async function POST(req: Request) {
  const c = await connectorFromRequest(req);
  if (!c) return json({ error: "Geçersiz API anahtarı" }, 401);
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return json({ error: "Geçersiz gövde" }, 400);
  await logRun(c, "ajan:" + p.data.step, 0, p.data.ok, p.data.message);
  return json({ ok: true });
}
