import { test } from "node:test";
import assert from "node:assert/strict";
import { agingFromBalance, mapChannel, windows } from "../src/core.mjs";
import { queriesFor } from "../src/adapters.mjs";
import { syncOnce } from "../src/index.mjs";

test("kanal eşleştirme", () => {
  const m = { ZNC: "zincir", HRC: "horeca" };
  assert.equal(mapChannel("znc", m), "zincir");
  assert.equal(mapChannel("HRC-OTEL", m), "horeca");
  assert.equal(mapChannel("", m), "yerel");
  assert.equal(mapChannel("X", m, "horeca"), "horeca");
});

test("bakiye yaşlandırma en yeni borçlardan geriye dağıtılır", () => {
  const a = agingFromBalance(1000, [
    { date: "2026-12-01", amount: 300 },
    { date: "2026-10-20", amount: 400 },
    { date: "2026-08-01", amount: 500 },
  ], "2026-12-11");
  assert.deepEqual(a, { d0_30: 300, d31_60: 400, d61_90: 0, d90: 300 });
  assert.deepEqual(agingFromBalance(-50, [{ date: "2026-12-01", amount: 10 }], "2026-12-11"), { d0_30: 0, d31_60: 0, d61_90: 0, d90: 0 });
  // Borç hareketi bakiyeyi karşılamıyorsa kalan devir 90+ sayılır
  assert.equal(agingFromBalance(100, [], "2026-12-11").d90, 100);
});

test("tarih pencereleri", () => {
  assert.deepEqual(windows("2026-01-01", "2026-02-15", 31), [["2026-01-01", "2026-01-31"], ["2026-02-01", "2026-02-15"]]);
});

test("Logo sorguları firma ve dönemle tablo adı üretir, geçersiz giriş reddedilir", () => {
  const q = queriesFor({ erp: "logo", logo: { firma: "1", donem: "3" } });
  assert.match(q.satislar, /LG_001_03_STLINE/);
  assert.match(q.musteriler, /LG_001_CLCARD/);
  assert.throws(() => queriesFor({ erp: "logo", logo: { firma: "1; DROP", donem: "1" } }));
  assert.throws(() => queriesFor({ erp: "sap" }));
  assert.equal(queriesFor({ erp: "mikro", sorgular: { urunler: "SELECT 1" } }).urunler, "SELECT 1");
});

test("eşitleme turu: kartlar, yaşlandırma ve parça parça satış gönderimi", async () => {
  const sent = [];
  const api = { send: async (e, b) => sent.push([e, b]), report: async () => {} };
  const fake = async (sql, p) => {
    if (sql.includes("ITEMS") && !sql.includes("STLINE")) return [{ code: "S1 ", name: "Yağ" }];
    if (sql.includes("SPECODE")) return [{ code: "C1", name: "Market A", grp: "ZNC" }];
    if (sql.includes("SUM(CASE WHEN L.SIGN")) return [{ code: "C1", bal: 500 }];
    if (sql.includes("L.SIGN = 0")) return [{ code: "C1", d: new Date("2026-12-05T00:00:00Z"), amt: 500 }];
    if (sql.includes("TRCODE IN (1,6)")) return [{ d: new Date(p.from + "T00:00:00Z"), supp: "Toros Yağ", prod: "S1", qty: 10, amount: 4000 }];
    if (sql.includes("STLINE")) return [{ d: new Date(p.from + "T00:00:00Z"), cust: "C1", prod: "S1", amount: 100.456 }, { d: new Date(p.from + "T00:00:00Z"), cust: "C1", prod: "S1", amount: 0 }];
    throw new Error("beklenmeyen sorgu");
  };
  const state = {};
  const s = await syncOnce({ cfg: { erp: "logo", logo: { firma: "001", donem: "01" }, kanalEslestirme: { ZNC: "zincir" }, ilkYuklemeGun: 60 }, runQuery: fake, api, today: "2026-12-11", state });
  assert.equal(s.urunler, 1);
  assert.equal(s.cariler, 1);
  const cust = sent.find(([e]) => e === "customers")[1].rows[0];
  assert.equal(cust.channel, "zincir");
  assert.deepEqual(cust.aging, { d0_30: 500, d31_60: 0, d61_90: 0, d90: 0 });
  const sales = sent.filter(([e]) => e === "sales");
  assert.equal(sales.length, 2); // 61 gün → 2 pencere
  assert.equal(sales[0][1].rows[0].amount, 100.46);
  assert.equal(sales[0][1].rows.length, 1); // sıfır tutar atlandı
  assert.equal(sent.find(([e]) => e === "products")[1].rows[0].code, "S1");
  assert.equal(state.ilkYuklemeTamam, true);
  const pur = sent.filter(([e]) => e === "purchases");
  assert.equal(pur.length, 2);
  assert.deepEqual(pur[0][1].rows[0], { date: "2026-10-12", supplier: "Toros Yağ", productCode: "S1", qty: 10, amount: 4000 });
});
