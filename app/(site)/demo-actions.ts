"use server";
import { headers } from "next/headers";
import { and, count, eq, gt } from "drizzle-orm";
import { db } from "@/db";
import { demoRequests } from "@/db/schema";
import { DEMO_RATE_LIMIT, demoSchema } from "@/lib/demo-request";
import { SECTOR_IDS } from "@/lib/sectors";

export type DemoState = { ok?: boolean; error?: string; values?: Record<string, string> };

export async function requestDemo(_prev: DemoState, form: FormData): Promise<DemoState> {
  const raw = Object.fromEntries([...form.entries()].map(([k, v]) => [k, typeof v === "string" ? v : ""]));
  // Bal küpü alanı: insanlar görmez, botlar doldurur. Bota başarı gibi görünür ama kaydedilmez.
  if (raw.website) return { ok: true };
  const p = demoSchema.safeParse(raw);
  if (!p.success) return { error: p.error.issues[0]?.message ?? "Formu kontrol edin", values: raw };
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "").trim() || null;
  if (ip) {
    const [{ n }] = await db.select({ n: count() }).from(demoRequests).where(and(eq(demoRequests.ip, ip), gt(demoRequests.createdAt, new Date(Date.now() - 3600_000))));
    if (n >= DEMO_RATE_LIMIT) return { error: "Çok fazla talep gönderildi. Lütfen biraz sonra tekrar deneyin.", values: raw };
  }
  const d = p.data;
  await db.insert(demoRequests).values({
    name: d.name, company: d.company, email: d.email.toLowerCase(), phone: d.phone,
    sector: d.sector && (SECTOR_IDS as readonly string[]).includes(d.sector) ? d.sector : null,
    erp: d.erp || null, city: d.city || null, message: d.message || null, ip,
  });
  return { ok: true };
}
