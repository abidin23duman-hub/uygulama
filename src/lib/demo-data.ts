/**
 * Sektöre göre örnek veri üretir: ürünler, müşteriler (market zincirinde şubeler), ~14 aylık satış,
 * hedefler, alacaklar, kasa/banka, çek ve ödeme takvimi, stok partileri, alış faturaları ve rakip fiyatları.
 * Hem `npm run db:seed` hem de "örnek verilerle başla" seçeneği bunu kullanır.
 */
import { eq } from "drizzle-orm";
import { db, schema as s } from "../db";
import type { Channel } from "../db/schema";
import { addDays, monthLength, todayTR, weekday } from "./dates";
import type { Sector } from "./sectors";

const rng = (seed: number) => { let x = (seed % 2147483646) + 1; return () => (x = (x * 16807) % 2147483647) / 2147483647; };
const CH: Channel[] = ["zincir", "yerel", "horeca"];
const CH_MARGIN = { zincir: -0.03, yerel: 0.02, horeca: 0.05 };

export type DemoOptions = {
  /** Günlük ortalama ciro (TL) */
  base?: number;
  seed?: number;
  /** Ürün kataloğundan kullanılacak sıra numaraları; boşsa hepsi */
  products?: number[];
  /** Rakip fiyatlarını giren kullanıcı */
  userId?: string | null;
  /** Hedef için geçen yıla göre büyüme */
  growth?: number;
};

/** Firmanın tüm iş verisini siler (kullanıcılar, üyelikler, bağlayıcılar ve firma kaydı kalır). */
export async function clearBusinessData(tid: string) {
  await db.transaction(async (tx) => {
    for (const t of [s.competitorPrices, s.purchases, s.sales, s.stockLots, s.cashItems, s.cashAccounts, s.creditLines, s.targets, s.customers, s.products]) {
      await tx.delete(t).where(eq(t.tenantId, tid));
    }
  });
}

export async function generateDemo(tid: string, sector: Sector, o: DemoOptions = {}) {
  const today = todayTR(), ref = addDays(today, -1), N = 430;
  const base = o.base ?? 1.2e6, r = rng((o.seed ?? 17) * 7919);
  const cat = (o.products ?? sector.demo.products.map((_, i) => i)).map((i) => sector.demo.products[i]);
  const mix = sector.demo.mix, alacak = sector.modules.alacak, cekAgirlik = sector.modules.cek;

  const prods = await db.insert(s.products).values(cat.map(([name, price, margin]) => ({ tenantId: tid, name, unitPrice: price, unitCost: Math.round(price * (1 - margin) * 100) / 100 }))).returning();
  const pw = prods.map(() => r() + 0.3), pws = pw.reduce((a, b) => a + b, 0);
  const trend = prods.map(() => -0.25 + r() * 0.55); // son 30 günde ürün bazlı ivme
  const custs = await db.insert(s.customers).values(sector.demo.customers.map(([name, channel]) => ({ tenantId: tid, name, channel }))).returning();
  const cw = custs.map(() => r() + 0.4);

  // Satışlar: gün × kanal × ürün. Market zincirinde pazar günü kapalı değildir.
  const week = sector.id === "market" ? [1.15, 0.9, 0.92, 0.95, 1, 1.12, 1.25] : [0.1, 1, 1.03, 0.97, 1.04, 1.13, 0.6];
  const rows: (typeof s.sales.$inferInsert)[] = [];
  const rev30 = new Map<string, number>();
  for (let i = N; i >= 0; i--) {
    const d = addDays(ref, -i), dt = new Date(d), doy = (dt.getTime() - Date.UTC(dt.getUTCFullYear(), 0, 1)) / 864e5;
    const lvl = base * Math.pow(1.36, -i / 365) * (1 + 0.07 * Math.sin(((doy - 100) / 365) * 2 * Math.PI));
    const tot = lvl * week[weekday(d)] * (0.9 + 0.2 * r());
    const c = mix.map((x) => x * (0.85 + 0.3 * r())), cs = c.reduce((a, b) => a + b, 0);
    CH.forEach((ch, ci) => {
      const chTot = (tot * c[ci]) / cs;
      const pool = custs.map((cu, k) => ({ cu, w: cu.channel === ch ? cw[k] : 0 })).filter((x) => x.w > 0);
      if (!pool.length) return;
      const pw2 = pool.reduce((a, b) => a + b.w, 0);
      prods.forEach((p, pi) => {
        const amount = Math.round(((chTot * pw[pi]) / pws) * (0.85 + 0.3 * r()) * (i < 30 ? 1 + trend[pi] * (1 - i / 30) : 1) * 100) / 100;
        let pick = r() * pw2, cu = pool[0].cu;
        for (const x of pool) { if ((pick -= x.w) <= 0) { cu = x.cu; break; } }
        const margin = Math.max(0.02, cat[pi][2] + CH_MARGIN[ch] + (r() - 0.5) * 0.02);
        rows.push({ tenantId: tid, date: d, channel: ch, productId: p.id, customerId: cu.id, amount, cost: Math.round(amount * (1 - margin) * 100) / 100 });
        if (i < 30) rev30.set(cu.id, (rev30.get(cu.id) ?? 0) + amount);
      });
    });
  }
  for (let i = 0; i < rows.length; i += 2000) await db.insert(s.sales).values(rows.slice(i, i + 2000));

  // Bu ay ve gelecek ay için hedef: geçen yılın aynı ayı × büyüme hedefi
  for (const m of [ref.slice(0, 7), addDays(ref.slice(0, 8) + "01", 40).slice(0, 7)]) {
    const lyFrom = addDays(m + "-01", -364), lyTo = addDays(m + "-" + String(monthLength(m + "-01")).padStart(2, "0"), -364);
    const ly = rows.filter((x) => x.date >= lyFrom && x.date <= lyTo).reduce((a, x) => a + x.amount, 0);
    if (ly > 0) await db.insert(s.targets).values({ tenantId: tid, month: m, amount: Math.round((ly * (o.growth ?? 1.4)) / 1e5) * 1e5 });
  }

  const total30 = [...rev30.values()].reduce((a, b) => a + b, 0), avg = total30 / 30;
  // Alacaklar ve limitler (perakende zincirinde müşteri alacağı yoktur)
  if (alacak) {
    for (const [k, cu] of custs.entries()) {
      const bal = (rev30.get(cu.id) ?? 0) * (cekAgirlik ? 1.6 + 0.8 * r() : 1.2 + 0.6 * r());
      const sh = [0.58, 0.24, 0.11, 0.07].map((x) => x * (0.6 + 0.8 * r())), ss = sh.reduce((a, b) => a + b, 0);
      const over = k === 1 || k === 8;
      await db.update(s.customers).set({
        due0to30: (bal * sh[0]) / ss, due31to60: (bal * sh[1]) / ss, due61to90: (bal * sh[2]) / ss, due90plus: r() < 0.4 ? 0 : (bal * sh[3]) / ss,
        creditLimit: Math.round((bal * (over ? 0.9 : 1.15 + 0.5 * r())) / 1e4) * 1e4,
      }).where(eq(s.customers.id, cu.id));
    }
  }
  await db.insert(s.cashAccounts).values([
    ["Kasa", sector.id === "market" ? 0.6 : 0.08], ["Vadesiz TL, Banka A", 2.1], ["Vadesiz TL, Banka B", 1.4], ["Vadesiz USD, Banka A (TL karşılığı)", 0.9],
  ].map(([name, f]) => ({ tenantId: tid, name: name as string, balance: Math.round(avg * (f as number) * (sector.id === "market" ? 2 : 1) * (0.8 + 0.4 * r())) })));
  await db.insert(s.creditLines).values([["Banka A rotatif", 22], ["Banka B spot kredi", 14], ["Banka C çek karnesi", cekAgirlik ? 18 : 9]].map(([name, f]) => {
    const l = Math.round((avg * (f as number)) / 1e5) * 1e5; return { tenantId: tid, name: name as string, limitAmount: l, used: Math.round(l * (0.35 + 0.6 * r())) };
  }));

  // Planlı nakit hareketleri. Çekin yaygın olduğu sektörlerde ödemelerin çoğu çekle, tahsilatların bir kısmı müşteri çekiyle.
  const sup = sector.demo.suppliers, cogs = 30 * avg * 0.84, items: (typeof s.cashItems.$inferInsert)[] = [];
  [3, 6, 8, 9, 12, 13, 17, 22, 27].forEach((dd, i) => items.push({
    tenantId: tid, dueDate: addDays(today, dd), party: sup[i % sup.length],
    kind: cekAgirlik ? (i % 3 === 0 ? "havale" : "verilen_cek") : i % 3 === 2 ? "verilen_cek" : "havale",
    amount: -Math.round((cogs * 0.88) / 9 * (0.7 + 0.6 * r())),
  }));
  if (alacak) {
    const due = cekAgirlik ? [2, 5, 8, 11, 15, 19, 23, 26, 29] : [5, 11, 19, 25];
    const share = cekAgirlik ? 0.45 : 0.1;
    due.forEach((dd, i) => items.push({ tenantId: tid, dueDate: addDays(today, dd), party: custs[i % custs.length].name, kind: "alinan_cek", amount: Math.round(((avg * 30 * share) / due.length) * (0.7 + 0.6 * r())) }));
  }
  const monthEnd = today.slice(0, 8) + String(monthLength(today)).padStart(2, "0");
  items.push({ tenantId: tid, dueDate: monthEnd > today ? monthEnd : addDays(today, 1), party: "Personel maaşları", kind: "maas", amount: -Math.round(avg * 30 * (sector.id === "market" ? 0.09 : 0.06)) });
  const sgk = Number(today.slice(8)) < 26 ? today.slice(0, 8) + "26" : addDays(today.slice(0, 8) + "01", 40).slice(0, 8) + "26";
  items.push({ tenantId: tid, dueDate: sgk, party: "SGK ve vergi", kind: "kamu", amount: -Math.round(avg * 30 * 0.03) });
  await db.insert(s.cashItems).values(items);

  // Stok partileri: raf ömrü kısa ürünlerde birden çok parti ve yakın SKT
  const lots: (typeof s.stockLots.$inferInsert)[] = [];
  prods.forEach((p, pi) => {
    const perish = sector.modules.skt && cat[pi][3], n = perish ? 2 + Math.floor(r() * 2) : 1;
    const dailyCost = (avg * pw[pi]) / pws * 0.85, days = 6 + r() * (sector.modules.skt ? 40 : 80);
    for (let k = 0; k < n; k++) {
      const left = perish ? Math.round(2 + r() * 45) : Math.round(sector.modules.skt ? 20 + r() * 200 : 400 + r() * 700), value = Math.round((dailyCost * days) / n);
      lots.push({ tenantId: tid, productId: p.id, lot: "L" + (240000 + Math.floor(r() * 9999)), expiryDate: addDays(today, left), value, qty: Math.max(1, Math.round(value / p.unitCost)) });
    }
  });
  await db.insert(s.stockLots).values(lots);

  // Alış faturaları (tedarikçi fiyat değişimleri için)
  const purch: (typeof s.purchases.$inferInsert)[] = [];
  prods.forEach((p, pi) => {
    let unit = p.unitCost * (0.9 + 0.05 * r());
    for (let d = 120; d >= 3; d -= 6 + Math.floor(r() * 6)) {
      if (r() < 0.25) unit *= 1 + (r() - 0.2) * 0.12; // ara sıra zam veya indirim
      const qty = Math.max(1, Math.round((avg * pw[pi] / pws * 5) / p.unitCost * (0.6 + 0.8 * r())));
      purch.push({ tenantId: tid, date: addDays(today, -d), supplier: sup[pi % sup.length], productId: p.id, qty, amount: Math.round(qty * unit * 100) / 100 });
    }
  });
  await db.insert(s.purchases).values(purch);

  // Sahadan girilmiş rakip fiyatları
  const cp: (typeof s.competitorPrices.$inferInsert)[] = [];
  prods.forEach((p) => {
    const bias = 0.93 + r() * 0.12;
    for (const rk of sector.demo.competitors) {
      if (r() < 0.35) continue;
      for (let k = 0; k < 2; k++) {
        const cu = custs[Math.floor(r() * custs.length)];
        const store = sector.id === "market" ? `${rk}, ${cu.name.replace(/ (Şube|Ekspres)$/, "")}` : cu.name;
        cp.push({ tenantId: tid, productId: p.id, competitor: rk, store, price: Math.round(p.unitPrice * bias * (0.97 + r() * 0.06) * 100) / 100, observedOn: addDays(today, -Math.floor(r() * 28)), enteredBy: o.userId ?? null });
      }
    }
  });
  if (cp.length) await db.insert(s.competitorPrices).values(cp);
  return { sales: rows.length };
}
