/**
 * Demo verisi: 3 örnek distribütör, kullanıcılar ve ~14 aylık satış.
 * Çalıştırma: npm run db:seed  (aynı demo firmaları silip yeniden oluşturur)
 */
import bcrypt from "bcryptjs";
import { inArray } from "drizzle-orm";
import { db, schema as s } from "../src/db";
import type { Channel } from "../src/db/schema";
import { addDays, monthLength, todayTR, weekday } from "../src/lib/dates";

const rng = (seed: number) => { let x = (seed % 2147483646) + 1; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
const CH: Channel[] = ["zincir", "yerel", "horeca"];
const CH_MARGIN = { zincir: -0.03, yerel: 0.02, horeca: 0.05 };

const CAT: [string, number, number, "k" | "s"][] = [
  ["Ayçiçek yağı 5 L", 520, 0.085, "k"], ["Baldo pirinç 2,5 kg", 210, 0.12, "k"], ["Spagetti makarna 500 g", 24, 0.14, "k"],
  ["Toz şeker 5 kg", 190, 0.07, "k"], ["Un 25 kg", 780, 0.09, "k"], ["Kırmızı mercimek 1 kg", 78, 0.15, "k"],
  ["Domates salçası 830 g", 95, 0.16, "k"], ["Siyah çay 1 kg", 310, 0.18, "k"], ["Pilavlık bulgur 2,5 kg", 98, 0.15, "k"],
  ["Zeytinyağı 1 L", 420, 0.13, "k"], ["Beyaz peynir 1 kg", 290, 0.19, "s"], ["Kaşar peyniri 700 g", 330, 0.17, "s"],
  ["UHT süt 1 L", 38, 0.1, "s"], ["Süzme yoğurt 1 kg", 95, 0.2, "s"], ["Tereyağı 500 g", 260, 0.15, "s"],
  ["Kangal sucuk 500 g", 310, 0.21, "s"], ["Yeşil zeytin 1 kg", 190, 0.22, "s"],
];
const CUS: [string, Channel][] = [
  ["Kuzey Yıldızı Market Zinciri", "zincir"], ["Bereket Süpermarketleri", "zincir"], ["Ekonomik Gross", "zincir"],
  ["Çınar Market", "yerel"], ["Güneş Bakkaliye", "yerel"], ["Ata Şarküteri", "yerel"], ["Doğa Market", "yerel"],
  ["Liman Otel", "horeca"], ["Sofra Restoran Grubu", "horeca"], ["Kampüs Yemek Hizmetleri", "horeca"],
];
const SUP = ["Toros Yağ Sanayi", "Anadolu Un Fabrikası", "Karadeniz Çay İşletmesi", "Yeşilova Süt Ürünleri", "Ege Bakliyat", "Çukurova Makarna"];
const TEN = [
  { slug: "akdeniz", name: "Akdeniz Gıda Dağıtım", city: "Antalya", erp: "Logo", plan: "profesyonel", base: 1.9e6, seed: 11, prods: [0, 1, 2, 3, 6, 7, 9, 10, 11, 12, 13, 16], ch: [0.38, 0.32, 0.3] },
  { slug: "marmara", name: "Marmara Toptan Gıda", city: "Kocaeli", erp: "Netsis", plan: "kurumsal", base: 3.6e6, seed: 29, prods: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], ch: [0.52, 0.36, 0.12] },
  { slug: "yayla", name: "Yayla Süt ve Şarküteri", city: "Konya", erp: "Mikro", plan: "baslangic", base: 0.72e6, seed: 47, prods: [10, 11, 12, 13, 14, 15, 16], ch: [0.3, 0.44, 0.26] },
];
const USERS = [
  { email: "patron@pusula.demo", name: "Demo Patron", tenants: ["akdeniz", "marmara", "yayla"], role: "owner" as const },
  { email: "yonetici@akdeniz.demo", name: "Ayşe Yönetici", tenants: ["akdeniz"], role: "manager" as const },
  { email: "izleyici@marmara.demo", name: "Mert İzleyici", tenants: ["marmara"], role: "viewer" as const },
];

async function main() {
  const today = todayTR(), ref = addDays(today, -1), N = 430;
  await db.delete(s.tenants).where(inArray(s.tenants.slug, TEN.map((t) => t.slug)));
  await db.delete(s.users).where(inArray(s.users.email, USERS.map((u) => u.email)));
  const hash = await bcrypt.hash("demo1234", 10);
  const users = await db.insert(s.users).values(USERS.map((u) => ({ email: u.email, name: u.name, passwordHash: hash }))).returning();

  for (const t of TEN) {
    const r = rng(t.seed * 7919);
    const [tenant] = await db.insert(s.tenants).values({ slug: t.slug, name: t.name, city: t.city, erp: t.erp, plan: t.plan }).returning();
    const tid = tenant.id;
    for (const u of USERS) if (u.tenants.includes(t.slug)) await db.insert(s.memberships).values({ userId: users.find((x) => x.email === u.email)!.id, tenantId: tid, role: u.role });

    const prods = await db.insert(s.products).values(t.prods.map((i) => ({ tenantId: tid, name: CAT[i][0], unitPrice: CAT[i][1], unitCost: Math.round(CAT[i][1] * (1 - CAT[i][2]) * 100) / 100 }))).returning();
    const pw = prods.map(() => r() + 0.3), pws = pw.reduce((a, b) => a + b, 0);
    const pm = t.prods.map((i) => CAT[i][2]);
    const trend = prods.map(() => -0.25 + r() * 0.55); // son 30 günde ürün bazlı ivme
    const custs = await db.insert(s.customers).values(CUS.map(([name, channel]) => ({ tenantId: tid, name, channel }))).returning();
    const cw = custs.map(() => r() + 0.4);

    // Satışlar: gün × kanal × ürün
    const rows: (typeof s.sales.$inferInsert)[] = [];
    const rev30 = new Map<string, number>();
    for (let i = N; i >= 0; i--) {
      const d = addDays(ref, -i), dt = new Date(d), doy = (dt.getTime() - Date.UTC(dt.getUTCFullYear(), 0, 1)) / 864e5;
      const wf = [0.1, 1, 1.03, 0.97, 1.04, 1.13, 0.6][weekday(d)];
      const lvl = t.base * Math.pow(1.36, -i / 365) * (1 + 0.07 * Math.sin(((doy - 100) / 365) * 2 * Math.PI));
      const tot = lvl * wf * (0.9 + 0.2 * r());
      const c = t.ch.map((x) => x * (0.85 + 0.3 * r())), cs = c.reduce((a, b) => a + b, 0);
      CH.forEach((ch, ci) => {
        const chTot = (tot * c[ci]) / cs;
        const pool = custs.map((cu, k) => ({ cu, w: cu.channel === ch ? cw[k] : 0 })).filter((x) => x.w > 0);
        const pw2 = pool.reduce((a, b) => a + b.w, 0);
        prods.forEach((p, pi) => {
          const amount = Math.round(((chTot * pw[pi]) / pws) * (0.85 + 0.3 * r()) * (i < 30 ? 1 + trend[pi] * (1 - i / 30) : 1) * 100) / 100;
          let pick = r() * pw2, cu = pool[0].cu;
          for (const x of pool) { if ((pick -= x.w) <= 0) { cu = x.cu; break; } }
          const margin = Math.max(0.02, pm[pi] + CH_MARGIN[ch] + (r() - 0.5) * 0.02);
          rows.push({ tenantId: tid, date: d, channel: ch, productId: p.id, customerId: cu.id, amount, cost: Math.round(amount * (1 - margin) * 100) / 100 });
          if (i < 30) rev30.set(cu.id, (rev30.get(cu.id) ?? 0) + amount);
        });
      });
    }
    for (let i = 0; i < rows.length; i += 2000) await db.insert(s.sales).values(rows.slice(i, i + 2000));
    // Bu ay ve gelecek ay için hedef: geçen yılın aynı ayı × büyüme hedefi
    const growth = [1.48, 1.4, 1.36][TEN.indexOf(t)];
    for (const m of [ref.slice(0, 7), addDays(ref.slice(0, 8) + "01", 40).slice(0, 7)]) {
      const lyFrom = addDays(m + "-01", -364), lyTo = addDays(m + "-" + String(monthLength(m + "-01")).padStart(2, "0"), -364);
      const ly = rows.filter((x) => x.date >= lyFrom && x.date <= lyTo).reduce((a, x) => a + x.amount, 0);
      if (ly > 0) await db.insert(s.targets).values({ tenantId: tid, month: m, amount: Math.round((ly * growth) / 1e5) * 1e5 });
    }

    const total30 = [...rev30.values()].reduce((a, b) => a + b, 0), avg = total30 / 30;
    // Alacaklar ve limitler
    for (const [k, cu] of custs.entries()) {
      const bal = (rev30.get(cu.id) ?? 0) * (1.2 + 0.6 * r());
      const sh = [0.58, 0.24, 0.11, 0.07].map((x) => x * (0.6 + 0.8 * r())), ss = sh.reduce((a, b) => a + b, 0);
      const over = k === 1 || k === 8;
      await db.update(s.customers).set({
        due0to30: (bal * sh[0]) / ss, due31to60: (bal * sh[1]) / ss, due61to90: (bal * sh[2]) / ss, due90plus: r() < 0.4 ? 0 : (bal * sh[3]) / ss,
        creditLimit: Math.round((bal * (over ? 0.9 : 1.15 + 0.5 * r())) / 1e4) * 1e4,
      }).where(inArray(s.customers.id, [cu.id]));
    }
    await db.insert(s.cashAccounts).values([
      ["Kasa", 0.08], ["Vadesiz TL, Banka A", 2.1], ["Vadesiz TL, Banka B", 1.4], ["Vadesiz USD, Banka A (TL karşılığı)", 0.9],
    ].map(([name, f]) => ({ tenantId: tid, name: name as string, balance: Math.round(avg * (f as number) * (0.8 + 0.4 * r())) })));
    await db.insert(s.creditLines).values([["Banka A rotatif", 22], ["Banka B spot kredi", 14], ["Banka C çek karnesi", 9]].map(([name, f]) => {
      const l = Math.round((avg * (f as number)) / 1e5) * 1e5; return { tenantId: tid, name: name as string, limitAmount: l, used: Math.round(l * (0.35 + 0.6 * r())) };
    }));
    // Planlı nakit hareketleri
    const cogs = 30 * avg * 0.84, items: (typeof s.cashItems.$inferInsert)[] = [];
    [3, 6, 8, 9, 12, 13, 17, 22, 27].forEach((dd, i) => items.push({ tenantId: tid, dueDate: addDays(today, dd), party: SUP[i % SUP.length], kind: i % 3 === 2 ? "verilen_cek" : "havale", amount: -Math.round((cogs * 0.88) / 9 * (0.7 + 0.6 * r())) }));
    [5, 11, 19, 25].forEach((dd, i) => items.push({ tenantId: tid, dueDate: addDays(today, dd), party: custs[i].name, kind: "alinan_cek", amount: Math.round(((avg * 30 * 0.1) / 4) * (0.7 + 0.6 * r())) }));
    const monthEnd = today.slice(0, 8) + String(monthLength(today)).padStart(2, "0");
    items.push({ tenantId: tid, dueDate: monthEnd > today ? monthEnd : addDays(today, 1), party: "Personel maaşları", kind: "maas", amount: -Math.round(avg * 30 * 0.06) });
    const sgk = Number(today.slice(8)) < 26 ? today.slice(0, 8) + "26" : addDays(today.slice(0, 8) + "01", 40).slice(0, 8) + "26";
    items.push({ tenantId: tid, dueDate: sgk, party: "SGK ve vergi", kind: "kamu", amount: -Math.round(avg * 30 * 0.03) });
    await db.insert(s.cashItems).values(items);
    // Stok partileri
    const lots: (typeof s.stockLots.$inferInsert)[] = [];
    prods.forEach((p, pi) => {
      const perish = CAT[t.prods[pi]][3] === "s", n = perish ? 2 + Math.floor(r() * 2) : 1;
      const dailyCost = (avg * pw[pi]) / pws * 0.85, days = 6 + r() * 40;
      for (let k = 0; k < n; k++) {
        const left = perish ? Math.round(2 + r() * 45) : Math.round(20 + r() * 200), value = Math.round((dailyCost * days) / n);
        lots.push({ tenantId: tid, productId: p.id, lot: "L" + (240000 + Math.floor(r() * 9999)), expiryDate: addDays(today, left), value, qty: Math.max(1, Math.round(value / p.unitCost)) });
      }
    });
    await db.insert(s.stockLots).values(lots);
    // Alış faturaları (tedarikçi fiyat değişimleri için) ve sahadan girilmiş rakip fiyatları
    const purch: (typeof s.purchases.$inferInsert)[] = [];
    prods.forEach((p, pi) => {
      let unit = p.unitCost * (0.9 + 0.05 * r());
      const sup = SUP[pi % SUP.length];
      for (let d = 120; d >= 3; d -= 6 + Math.floor(r() * 6)) {
        if (r() < 0.25) unit *= 1 + (r() - 0.2) * 0.12; // ara sıra zam veya indirim
        const qty = Math.round(50 + r() * 400);
        purch.push({ tenantId: tid, date: addDays(today, -d), supplier: sup, productId: p.id, qty, amount: Math.round(qty * unit * 100) / 100 });
      }
    });
    await db.insert(s.purchases).values(purch);
    const RAKIP = ["Anadolu Toptan", "Ege Gıda Dağıtım", "Kardeşler Toptan"];
    const owner = users.find((u) => u.email === "patron@pusula.demo")!;
    const cp: (typeof s.competitorPrices.$inferInsert)[] = [];
    prods.forEach((p) => {
      const bias = 0.93 + r() * 0.12;
      for (const rk of RAKIP) {
        if (r() < 0.35) continue;
        for (let k = 0; k < 2; k++) cp.push({ tenantId: tid, productId: p.id, competitor: rk, store: custs[Math.floor(r() * custs.length)].name, price: Math.round(p.unitPrice * bias * (0.97 + r() * 0.06) * 100) / 100, observedOn: addDays(today, -Math.floor(r() * 28)), enteredBy: owner.id });
      }
    });
    if (cp.length) await db.insert(s.competitorPrices).values(cp);
    console.log(`${t.name}: ${rows.length} satış satırı`);
  }
  console.log("Hazır. Giriş: patron@pusula.demo / demo1234");
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
