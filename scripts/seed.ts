/**
 * Demo verisi: farklı sektörlerden 6 örnek firma, kullanıcılar ve ~14 aylık satış.
 * Çalıştırma: npm run db:seed  (aynı demo firmaları silip yeniden oluşturur)
 */
import bcrypt from "bcryptjs";
import { inArray } from "drizzle-orm";
import { db, schema as s } from "../src/db";
import { generateDemo } from "../src/lib/demo-data";
import { SECTORS, type SectorId } from "../src/lib/sectors";

const TEN: { slug: string; name: string; city: string; erp: string; plan: string; sector: SectorId; base: number; seed: number; growth: number; prods?: number[] }[] = [
  { slug: "akdeniz", name: "Akdeniz Gıda Dağıtım", city: "Antalya", erp: "Logo", plan: "profesyonel", sector: "gida", base: 1.9e6, seed: 11, growth: 1.48 },
  { slug: "marmara", name: "Marmara Toptan Gıda", city: "Kocaeli", erp: "Netsis", plan: "kurumsal", sector: "gida", base: 3.6e6, seed: 29, growth: 1.4, prods: [0, 1, 2, 3, 4, 5, 6] },
  { slug: "yayla", name: "Yayla Süt ve Şarküteri", city: "Konya", erp: "Mikro", plan: "baslangic", sector: "gida", base: 0.72e6, seed: 47, growth: 1.36, prods: [7, 8, 9, 10, 11] },
  { slug: "kale-yapi", name: "Kale Yapı Market", city: "Bursa", erp: "Netsis", plan: "profesyonel", sector: "yapi", base: 2.4e6, seed: 53, growth: 1.38 },
  { slug: "sifa-ecza", name: "Şifa Ecza Deposu", city: "İzmir", erp: "Logo", plan: "profesyonel", sector: "ilac", base: 1.6e6, seed: 61, growth: 1.42 },
  { slug: "bereket-market", name: "Bereket Market Zinciri", city: "Antalya", erp: "Mikro", plan: "kurumsal", sector: "market", base: 2.2e6, seed: 71, growth: 1.35 },
];
const ALL = TEN.map((t) => t.slug);
const USERS = [
  { email: "patron@pusula.demo", name: "Demo Patron", tenants: ALL, role: "owner" as const },
  { email: "yonetici@akdeniz.demo", name: "Ayşe Yönetici", tenants: ["akdeniz"], role: "manager" as const },
  { email: "izleyici@marmara.demo", name: "Mert İzleyici", tenants: ["marmara"], role: "viewer" as const },
];

async function main() {
  await db.delete(s.tenants).where(inArray(s.tenants.slug, ALL));
  await db.delete(s.users).where(inArray(s.users.email, USERS.map((u) => u.email)));
  const hash = await bcrypt.hash("demo1234", 10);
  const users = await db.insert(s.users).values(USERS.map((u) => ({ email: u.email, name: u.name, passwordHash: hash }))).returning();
  const owner = users.find((u) => u.email === "patron@pusula.demo")!;

  for (const t of TEN) {
    const [tenant] = await db.insert(s.tenants).values({ slug: t.slug, name: t.name, city: t.city, erp: t.erp, plan: t.plan, sector: t.sector, demoData: true, billingStatus: "active", paidUntil: new Date(Date.now() + 3650 * 864e5) }).returning();
    for (const u of USERS) if (u.tenants.includes(t.slug)) await db.insert(s.memberships).values({ userId: users.find((x) => x.email === u.email)!.id, tenantId: tenant.id, role: u.role });
    const res = await generateDemo(tenant.id, SECTORS[t.sector], { base: t.base, seed: t.seed, growth: t.growth, products: t.prods, userId: owner.id });
    console.log(`${t.name} (${SECTORS[t.sector].label}): ${res.sales} satış satırı`);
  }
  console.log("Hazır. Giriş: patron@pusula.demo / demo1234");
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
