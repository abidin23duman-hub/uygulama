import "server-only";
import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema as s } from "@/db";
import { clearBusinessData, generateDemo } from "./demo-data";
import { SECTOR_IDS, SECTORS, type SectorId } from "./sectors";
import { trialDays } from "./plans";

export const FirmFields = z.object({
  firm: z.string().trim().min(2, "Firma adı en az 2 karakter olmalı").max(80, "Firma adı çok uzun"),
  city: z.string().trim().max(40).optional().transform((v) => v || null),
  sector: z.enum(SECTOR_IDS, { message: "Sektör seçin" }),
});

const slugify = (v: string) =>
  v.toLocaleLowerCase("tr-TR").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "firma";

/** Yeni firma açar, kullanıcıyı sahibi yapar; istenirse sektöre uygun örnek veriyi yükler. */
export async function createTenant(o: { name: string; city: string | null; sector: SectorId; ownerId: string; demo: boolean }) {
  const [t] = await db.insert(s.tenants).values({
    name: o.name, city: o.city, sector: o.sector, trialEndsAt: new Date(Date.now() + trialDays() * 864e5), slug: `${slugify(o.name)}-${randomBytes(3).toString("hex")}`,
  }).returning({ id: s.tenants.id });
  await db.insert(s.memberships).values({ userId: o.ownerId, tenantId: t.id, role: "owner" });
  if (o.demo) await loadDemo(t.id, o.sector, o.ownerId);
  return t.id;
}

export async function loadDemo(tid: string, sector: SectorId, userId: string) {
  await generateDemo(tid, SECTORS[sector], { userId, seed: parseInt(tid.slice(0, 6), 16) % 9973 });
  await db.update(s.tenants).set({ demoData: true }).where(eq(s.tenants.id, tid));
}

export async function removeDemo(tid: string) {
  await clearBusinessData(tid);
  await db.update(s.tenants).set({ demoData: false }).where(eq(s.tenants.id, tid));
}
