import "server-only";
import { and, desc, gte, inArray, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { todayTR } from "./dates";
import { FX_CODES, businessDays, fetchTcmb } from "./fx";

/** Eksik günlerin kurlarını TCMB'den çeker ve kaydeder. Kaç günün eklendiğini döner. */
export async function syncFx(days = 7): Promise<{ added: number; errors: string[] }> {
  const today = todayTR();
  const want = businessDays(today, days);
  const have = new Set((await db.selectDistinct({ d: s.fxRates.date }).from(s.fxRates).where(and(gte(s.fxRates.date, want[0] ?? today), inArray(s.fxRates.code, FX_CODES)))).map((r) => r.d));
  let added = 0;
  const errors: string[] = [];
  for (const day of want) {
    if (have.has(day)) continue;
    try {
      // Bugünün dosyası arşive geç düşebildiği için bugün için today.xml kullanılır.
      const r = await fetchTcmb(day === today ? undefined : day);
      if (!r) continue;
      const rows = r.rates.filter((x) => FX_CODES.includes(x.code)).map((x) => ({ date: r.date, ...x }));
      if (!rows.length) continue;
      await db.insert(s.fxRates).values(rows).onConflictDoUpdate({ target: [s.fxRates.date, s.fxRates.code], set: { buying: sql`excluded.buying`, selling: sql`excluded.selling` } });
      added++;
    } catch (e) {
      errors.push(`${day}: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
  return { added, errors };
}

export async function latestFxDate() {
  const r = await db.select({ d: s.fxRates.date }).from(s.fxRates).orderBy(desc(s.fxRates.date)).limit(1);
  return r[0]?.d ?? null;
}
