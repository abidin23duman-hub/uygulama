import { lt } from "drizzle-orm";
import { db } from "@/db";
import { demoRequests } from "@/db/schema";
import { DEMO_RETENTION_DAYS } from "@/lib/demo-request";
import { syncFx } from "@/lib/fx-sync";

/**
 * Günlük kur güncellemesi. Zamanlayıcı (ör. Vercel Cron, sunucu crontab) her iş günü 15:45 sonrası çağırır:
 *   curl -H "Authorization: Bearer $CRON_SECRET" https://.../api/cron/kurlar?gun=7
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) return Response.json({ error: "Yetkisiz" }, { status: 401 });
  const days = Math.min(400, Math.max(1, Number(new URL(req.url).searchParams.get("gun")) || 7));
  // Aydınlatma metnindeki saklama süresi: eski demo talepleri silinir
  await db.delete(demoRequests).where(lt(demoRequests.createdAt, new Date(Date.now() - DEMO_RETENTION_DAYS * 86_400_000)));
  return Response.json(await syncFx(days));
}
