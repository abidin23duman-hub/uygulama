import "server-only";
import { and, asc, between, desc, eq, gte, ilike, lte, sql, type SQL } from "drizzle-orm";
import type { BetaTool } from "@anthropic-ai/sdk/resources/beta/messages/messages";
import { db, schema as s } from "@/db";
import type { Channel } from "@/db/schema";
import { addDays, daysBetween, todayTR } from "../dates";
import { cashForecast } from "../metrics";
import { sectorOf } from "../sectors";

/**
 * Asistanın kullanabildiği veri araçları. Hepsi yalnızca okur ve her sorgu oturumdaki
 * firmanın kimliğiyle (tid) sınırlanır; model firmayı seçemez, SQL yazamaz.
 */

const YMD = { type: "string", description: "Tarih, YYYY-MM-DD" } as const;
const LIMIT = { type: "integer", minimum: 1, maximum: 50, description: "En fazla kaç satır (varsayılan 20)" } as const;

export const TOOLS: BetaTool[] = [
  {
    name: "satis",
    description: "Satış (ciro) toplamları. Tarih aralığında toplam ya da güne, haftaya, aya, kanala, müşteriye veya ürüne göre gruplanmış ciro, maliyet ve brüt marj döner. Müşteri veya ürün adına göre süzülebilir. Karşılaştırma için iki ayrı dönemi ayrı ayrı sorgulayın.",
    input_schema: {
      type: "object",
      properties: {
        baslangic: YMD, bitis: YMD,
        grupla: { type: "string", enum: ["toplam", "gun", "hafta", "ay", "kanal", "musteri", "urun"] },
        musteri: { type: "string", description: "Müşteri adında geçen metin (isteğe bağlı)" },
        urun: { type: "string", description: "Ürün adında geçen metin (isteğe bağlı)" },
        siralama: { type: "string", enum: ["ciro_azalan", "ciro_artan", "tarih"], description: "Varsayılan: gün/hafta/ay için tarih, diğerleri için ciro_azalan" },
        limit: LIMIT,
      },
      required: ["baslangic", "bitis", "grupla"],
      additionalProperties: false,
    },
  },
  {
    name: "cariler",
    description: "Müşteri (cari) listesi: kanal, kredi limiti, toplam alacak bakiyesi ve vade kovaları (0-30, 31-60, 61-90, 90+ gün), limit doluluğu. Gecikmiş ödeme sorularında vadesi geçen alacak = 31-60 + 61-90 + 90+ kovaları. Bu veri bugünkü durumdur, geçmiş tarihli değildir.",
    input_schema: {
      type: "object",
      properties: {
        ara: { type: "string", description: "Müşteri adında geçen metin (isteğe bağlı)" },
        siralama: { type: "string", enum: ["bakiye", "vadesi_gecen", "90_ustu", "limit_doluluk", "ad"] },
        limit: LIMIT,
      },
      required: ["siralama"],
      additionalProperties: false,
    },
  },
  {
    name: "nakit",
    description: "Kasa/banka hesap bakiyeleri, kredi limitleri ve kullanımı, önümüzdeki günlerdeki planlı nakit hareketleri (alınan/verilen çek, havale, maaş, vergi; giriş +, çıkış −) ve bu dönem için nakit tahmini (en düşük bakiye günü).",
    input_schema: {
      type: "object",
      properties: { gun: { type: "integer", minimum: 1, maximum: 90, description: "Bugünden itibaren kaç gün (varsayılan 30)" } },
      additionalProperties: false,
    },
  },
  {
    name: "stok",
    description: "Stok partileri: ürün, parti, son kullanma tarihi, kalan gün, adet ve değer. Toplam stok değerini de döner.",
    input_schema: {
      type: "object",
      properties: {
        skt_gun: { type: "integer", minimum: 0, maximum: 3650, description: "Yalnızca son kullanma tarihine bu kadar gün ya da daha az kalanlar (isteğe bağlı)" },
        urun: { type: "string", description: "Ürün adında geçen metin (isteğe bağlı)" },
        limit: LIMIT,
      },
      additionalProperties: false,
    },
  },
  {
    name: "alislar",
    description: "Alış faturası (tedarikçi) toplamları: tarih aralığında tedarikçiye, ürüne veya aya göre tutar, miktar ve ortalama birim fiyat.",
    input_schema: {
      type: "object",
      properties: {
        baslangic: YMD, bitis: YMD,
        grupla: { type: "string", enum: ["toplam", "tedarikci", "urun", "ay"] },
        tedarikci: { type: "string" }, urun: { type: "string" }, limit: LIMIT,
      },
      required: ["baslangic", "bitis", "grupla"],
      additionalProperties: false,
    },
  },
  {
    name: "rakip_fiyatlari",
    description: "Sahadan girilen rakip raf/teklif fiyatları, bizim liste fiyatımızla birlikte.",
    input_schema: {
      type: "object",
      properties: { baslangic: YMD, bitis: YMD, urun: { type: "string" }, rakip: { type: "string" }, limit: LIMIT },
      required: ["baslangic", "bitis"],
      additionalProperties: false,
    },
  },
  {
    name: "hedefler",
    description: "Aylık ciro hedefleri ve aynı aylardaki gerçekleşen ciro.",
    input_schema: {
      type: "object",
      properties: { ay_baslangic: { type: "string", description: "YYYY-MM" }, ay_bitis: { type: "string", description: "YYYY-MM" } },
      required: ["ay_baslangic", "ay_bitis"],
      additionalProperties: false,
    },
  },
];

type In = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim().slice(0, 80) : undefined);
const lim = (v: unknown, d = 20) => Math.min(50, Math.max(1, Number.isInteger(v) ? (v as number) : d));
const ymd = (v: unknown, name: string) => {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v))) throw new ToolInputError(`${name} YYYY-MM-DD biçiminde olmalı`);
  return v;
};
const like = (v: string) => `%${v.replace(/[\\%_]/g, (c) => "\\" + c)}%`;
const r2 = (n: number) => Math.round(n * 100) / 100;

export class ToolInputError extends Error {}

function range(i: In) {
  const from = ymd(i.baslangic, "baslangic"), to = ymd(i.bitis, "bitis");
  if (from > to) throw new ToolInputError("baslangic, bitis'ten sonra olamaz");
  if (daysBetween(from, to) > 1200) throw new ToolInputError("Aralık en fazla 1200 gün olabilir");
  return { from, to };
}

export async function runTool(tid: string, sector: string, name: string, input: In): Promise<unknown> {
  const sec = sectorOf(sector);
  const ch = (c: Channel) => sec.channels[c];
  switch (name) {
    case "satis": {
      const { from, to } = range(input);
      const g = String(input.grupla);
      const key: SQL<string> | null =
        g === "gun" ? sql<string>`${s.sales.date}::text`
        : g === "hafta" ? sql<string>`date_trunc('week', ${s.sales.date})::date::text`
        : g === "ay" ? sql<string>`to_char(${s.sales.date}, 'YYYY-MM')`
        : g === "kanal" ? sql<string>`${s.sales.channel}::text`
        : g === "musteri" ? sql<string>`coalesce(${s.customers.name}, '(müşterisiz satır)')`
        : g === "urun" ? sql<string>`coalesce(${s.products.name}, '(ürünsüz satır)')`
        : null;
      const conds = [eq(s.sales.tenantId, tid), between(s.sales.date, from, to)];
      const m = str(input.musteri), u = str(input.urun);
      if (m) conds.push(ilike(s.customers.name, like(m)));
      if (u) conds.push(ilike(s.products.name, like(u)));
      const ciro = sql<string>`sum(${s.sales.amount})`;
      const cols = {
        k: key ?? sql<string>`'toplam'`,
        ciro,
        maliyet: sql<string>`sum(coalesce(${s.sales.cost}, 0))`,
        maliyetli: sql<string>`sum(case when ${s.sales.cost} is null then 0 else ${s.sales.amount} end)`,
        satir: sql<string>`count(*)`,
        gun: sql<string>`count(distinct ${s.sales.date})`,
      };
      let q = db.select(cols).from(s.sales)
        .leftJoin(s.customers, eq(s.sales.customerId, s.customers.id))
        .leftJoin(s.products, eq(s.sales.productId, s.products.id))
        .where(and(...conds)).$dynamic();
      if (key) q = q.groupBy(key);
      const order = String(input.siralama ?? (["gun", "hafta", "ay"].includes(g) ? "tarih" : "ciro_azalan"));
      q = q.orderBy(order === "tarih" ? asc(cols.k) : order === "ciro_artan" ? asc(ciro) : desc(ciro));
      const rows = await q.limit(key ? lim(input.limit, ["gun", "hafta", "ay"].includes(g) ? 50 : 20) : 1);
      const total = key ? await runTool(tid, sector, "satis", { ...input, grupla: "toplam" }) : null;
      const out = rows.map((r) => {
        const amt = Number(r.ciro ?? 0), cost = Number(r.maliyet ?? 0), costed = Number(r.maliyetli ?? 0);
        return {
          ...(g === "toplam" ? {} : { [g === "hafta" ? "hafta_baslangici" : g]: g === "kanal" ? ch(r.k as Channel) : r.k }),
          ciro_tl: Math.round(amt),
          brut_marj: costed > 0 ? r2((costed - cost) / costed) : null,
          ...(g === "toplam" ? { satisli_gun: Number(r.gun) } : {}),
        };
      });
      return g === "toplam" ? { donem: `${from} - ${to}`, ...(out[0] ?? { ciro_tl: 0 }) } : { donem: `${from} - ${to}`, satirlar: out, genel_toplam: total };
    }
    case "cariler": {
      const conds = [eq(s.customers.tenantId, tid)];
      const a = str(input.ara);
      if (a) conds.push(ilike(s.customers.name, like(a)));
      const rows = await db.select().from(s.customers).where(and(...conds));
      const list = rows.map((c) => {
        const bakiye = c.due0to30 + c.due31to60 + c.due61to90 + c.due90plus;
        const gecen = c.due31to60 + c.due61to90 + c.due90plus;
        return {
          musteri: c.name, kanal: ch(c.channel), kredi_limiti_tl: Math.round(c.creditLimit), bakiye_tl: Math.round(bakiye),
          vade_0_30_tl: Math.round(c.due0to30), vade_31_60_tl: Math.round(c.due31to60), vade_61_90_tl: Math.round(c.due61to90), vade_90_ustu_tl: Math.round(c.due90plus),
          vadesi_gecen_tl: Math.round(gecen), limit_doluluk: c.creditLimit > 0 ? r2(bakiye / c.creditLimit) : null,
        };
      });
      const by = String(input.siralama);
      const sortKey = (x: (typeof list)[number]) =>
        by === "vadesi_gecen" ? x.vadesi_gecen_tl : by === "90_ustu" ? x.vade_90_ustu_tl : by === "limit_doluluk" ? x.limit_doluluk ?? -1 : x.bakiye_tl;
      if (by === "ad") list.sort((x, y) => x.musteri.localeCompare(y.musteri, "tr"));
      else list.sort((x, y) => sortKey(y) - sortKey(x));
      const sum = (f: (x: (typeof list)[number]) => number) => list.reduce((t, x) => t + f(x), 0);
      return {
        musteri_sayisi: list.length,
        toplam_alacak_tl: sum((x) => x.bakiye_tl), toplam_vadesi_gecen_tl: sum((x) => x.vadesi_gecen_tl), toplam_90_ustu_tl: sum((x) => x.vade_90_ustu_tl),
        satirlar: list.slice(0, lim(input.limit)),
      };
    }
    case "nakit": {
      const days = Math.min(90, Math.max(1, Number.isInteger(input.gun) ? (input.gun as number) : 30));
      const today = todayTR();
      const [acc, lines, items, s30] = await Promise.all([
        db.select().from(s.cashAccounts).where(eq(s.cashAccounts.tenantId, tid)).orderBy(desc(s.cashAccounts.balance)),
        db.select().from(s.creditLines).where(eq(s.creditLines.tenantId, tid)),
        db.select().from(s.cashItems).where(and(eq(s.cashItems.tenantId, tid), between(s.cashItems.dueDate, addDays(today, 1), addDays(today, days)))).orderBy(asc(s.cashItems.dueDate)),
        db.select({ t: sql<string>`coalesce(sum(${s.sales.amount}),0)` }).from(s.sales).where(and(eq(s.sales.tenantId, tid), between(s.sales.date, addDays(today, -30), addDays(today, -1)))),
      ]);
      const cash = acc.reduce((t, a) => t + a.balance, 0);
      const fc = cashForecast({ today, start: cash, avgDaily: Number(s30[0]?.t ?? 0) / 30, items: items.map((i) => ({ dueDate: i.dueDate, amount: i.amount })), days });
      const KIND: Record<string, string> = { havale: "havale/EFT", verilen_cek: "verilen çek", alinan_cek: "alınan çek", maas: "maaş", kamu: "vergi/SGK", diger: "diğer" };
      return {
        bugun: today,
        hesaplar: acc.map((a) => ({ hesap: a.name, bakiye_tl: Math.round(a.balance) })),
        toplam_nakit_tl: Math.round(cash),
        krediler: lines.map((l) => ({ kredi: l.name, limit_tl: Math.round(l.limitAmount), kullanilan_tl: Math.round(l.used) })),
        planli_hareketler: items.slice(0, 60).map((i) => ({ vade: i.dueDate, taraf: i.party, tur: KIND[i.kind] ?? i.kind, tutar_tl: Math.round(i.amount) })),
        planli_hareket_sayisi: items.length,
        tahmin_notu: "Tahmin: son 30 günün günlük ortalama cirosunun %90'ı tahsil edilir varsayımı + planlı hareketler.",
        en_dusuk_bakiye: { tarih: fc.min.date, tl: Math.round(fc.min.balance) },
        donem_sonu_bakiye_tl: Math.round(fc.points[fc.points.length - 1].balance),
      };
    }
    case "stok": {
      const today = todayTR();
      const conds = [eq(s.stockLots.tenantId, tid)];
      if (Number.isInteger(input.skt_gun)) conds.push(lte(s.stockLots.expiryDate, addDays(today, input.skt_gun as number)), gte(s.stockLots.expiryDate, today));
      const u = str(input.urun);
      if (u) conds.push(ilike(s.products.name, like(u)));
      const rows = await db.select({ urun: s.products.name, parti: s.stockLots.lot, skt: s.stockLots.expiryDate, adet: s.stockLots.qty, deger: s.stockLots.value })
        .from(s.stockLots).innerJoin(s.products, eq(s.stockLots.productId, s.products.id))
        .where(and(...conds)).orderBy(asc(s.stockLots.expiryDate));
      return {
        bugun: today, parti_sayisi: rows.length,
        toplam_deger_tl: Math.round(rows.reduce((t, r) => t + r.deger, 0)),
        satirlar: rows.slice(0, lim(input.limit)).map((r) => ({ ...r, kalan_gun: daysBetween(today, r.skt), deger: Math.round(r.deger) })),
      };
    }
    case "alislar": {
      const { from, to } = range(input);
      const g = String(input.grupla);
      const key = g === "tedarikci" ? sql<string>`${s.purchases.supplier}`
        : g === "urun" ? sql<string>`coalesce(${s.products.name}, '(ürünsüz satır)')`
        : g === "ay" ? sql<string>`to_char(${s.purchases.date}, 'YYYY-MM')` : null;
      const conds = [eq(s.purchases.tenantId, tid), between(s.purchases.date, from, to)];
      const t = str(input.tedarikci), u = str(input.urun);
      if (t) conds.push(ilike(s.purchases.supplier, like(t)));
      if (u) conds.push(ilike(s.products.name, like(u)));
      const tutar = sql<string>`sum(${s.purchases.amount})`;
      const cols = { k: key ?? sql<string>`'toplam'`, tutar, miktar: sql<string>`sum(${s.purchases.qty})` };
      let q = db.select(cols).from(s.purchases).leftJoin(s.products, eq(s.purchases.productId, s.products.id)).where(and(...conds)).$dynamic();
      if (key) q = q.groupBy(key);
      q = q.orderBy(g === "ay" ? asc(cols.k) : desc(tutar));
      const rows = await q.limit(lim(input.limit));
      return {
        donem: `${from} - ${to}`,
        satirlar: rows.map((r) => {
          const amt = Number(r.tutar ?? 0), qty = Number(r.miktar ?? 0);
          return { [g]: r.k, tutar_tl: Math.round(amt), miktar: r2(qty), ort_birim_fiyat_tl: qty > 0 ? r2(amt / qty) : null };
        }),
      };
    }
    case "rakip_fiyatlari": {
      const { from, to } = range(input);
      const conds = [eq(s.competitorPrices.tenantId, tid), between(s.competitorPrices.observedOn, from, to)];
      const u = str(input.urun), r = str(input.rakip);
      if (u) conds.push(ilike(s.products.name, like(u)));
      if (r) conds.push(ilike(s.competitorPrices.competitor, like(r)));
      const rows = await db.select({ tarih: s.competitorPrices.observedOn, urun: s.products.name, rakip: s.competitorPrices.competitor, nokta: s.competitorPrices.store, fiyat: s.competitorPrices.price, liste: s.products.unitPrice })
        .from(s.competitorPrices).innerJoin(s.products, eq(s.competitorPrices.productId, s.products.id))
        .where(and(...conds)).orderBy(desc(s.competitorPrices.observedOn)).limit(lim(input.limit, 30));
      return { satirlar: rows.map((x) => ({ ...x, fark: x.liste > 0 ? r2(x.fiyat / x.liste - 1) : null })) };
    }
    case "hedefler": {
      const a = String(input.ay_baslangic ?? ""), b = String(input.ay_bitis ?? "");
      if (!/^\d{4}-\d{2}$/.test(a) || !/^\d{4}-\d{2}$/.test(b)) throw new ToolInputError("Aylar YYYY-MM biçiminde olmalı");
      const [tg, act] = await Promise.all([
        db.select().from(s.targets).where(and(eq(s.targets.tenantId, tid), between(s.targets.month, a, b))).orderBy(asc(s.targets.month)),
        db.select({ ay: sql<string>`to_char(${s.sales.date}, 'YYYY-MM')`, t: sql<string>`sum(${s.sales.amount})` }).from(s.sales)
          .where(and(eq(s.sales.tenantId, tid), gte(s.sales.date, `${a}-01`), sql`to_char(${s.sales.date}, 'YYYY-MM') <= ${b}`)).groupBy(sql`1`).orderBy(sql`1`),
      ]);
      const months = [...new Set([...tg.map((t) => t.month), ...act.map((x) => x.ay)])].sort();
      return {
        aylar: months.map((m) => {
          const h = tg.find((t) => t.month === m)?.amount ?? null, g = Number(act.find((x) => x.ay === m)?.t ?? 0);
          return { ay: m, hedef_tl: h == null ? null : Math.round(h), gerceklesen_tl: Math.round(g), oran: h ? r2(g / h) : null };
        }),
        not: "Bu ay için gerçekleşen, ayın bugüne kadarki kısmıdır.",
      };
    }
    default:
      throw new ToolInputError(`Bilinmeyen araç: ${name}`);
  }
}

/** Firmanın veri aralığı ve sayıları: modele bağlam olarak verilir. */
export async function dataProfile(tid: string) {
  const [sales] = await db.select({ min: sql<string | null>`min(${s.sales.date})::text`, max: sql<string | null>`max(${s.sales.date})::text` }).from(s.sales).where(eq(s.sales.tenantId, tid));
  const [counts] = await db.select({
    musteri: sql<string>`(select count(*) from ${s.customers} where ${s.customers.tenantId} = ${tid})`,
    urun: sql<string>`(select count(*) from ${s.products} where ${s.products.tenantId} = ${tid})`,
    alis: sql<string>`(select count(*) from ${s.purchases} where ${s.purchases.tenantId} = ${tid})`,
  }).from(sql`(select 1) x`);
  return { satisIlk: sales?.min ?? null, satisSon: sales?.max ?? null, musteri: Number(counts.musteri), urun: Number(counts.urun), alis: Number(counts.alis) };
}
