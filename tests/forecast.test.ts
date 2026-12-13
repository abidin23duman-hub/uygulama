import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays } from "../src/lib/dates";
import { collectionRisk, orderForecast, stockForecast } from "../src/lib/forecast";

const ref = "2026-12-12";
const series = (n: number, f: (i: number) => number) => new Map(Array.from({ length: n }, (_, i) => [addDays(ref, -i), f(i)] as [string, number]));

test("stok: sabit tüketimde yeterlilik ve sipariş", () => {
  const f = stockForecast({ name: "A", stock: 500, daily: series(60, () => 100) }, ref);
  assert.equal(f.demand, 100);
  assert.equal(f.cover, 5);
  assert.equal(f.status, "az");
  assert.equal(f.runOut, "2026-12-17");
  assert.equal(f.order, 100 * 17 - 500);
  assert.equal(stockForecast({ name: "B", stock: 200, daily: series(60, () => 100) }, ref).status, "kritik");
  assert.equal(stockForecast({ name: "E", stock: 1000, daily: series(60, () => 100) }, ref).status, "siparis");
  assert.equal(stockForecast({ name: "F", stock: 3000, daily: series(60, () => 100) }, ref).status, "normal");
  assert.equal(stockForecast({ name: "C", stock: 20000, daily: series(60, () => 100) }, ref).status, "fazla");
  assert.equal(stockForecast({ name: "D", stock: 10, daily: new Map() }, ref).status, "satis_yok");
});

test("stok: geçen yılın mevsim etkisi", () => {
  // Geçen yıl önümüzdeki 14 gün, son 14 günün iki katı
  const d = series(60, () => 100);
  for (let i = 0; i < 14; i++) { d.set(addDays(ref, -364 - i), 100); d.set(addDays(ref, -364 + 1 + i), 200); }
  const f = stockForecast({ name: "A", stock: 1000, daily: d }, ref);
  assert.equal(f.season, 1.6); // üst sınır
  assert.equal(Math.round(f.demand), 160);
});

test("sipariş: haftalık müşteri gecikince uyarı", () => {
  const days = new Map<string, number>();
  for (let w = 2; w < 16; w++) days.set(addDays(ref, -w * 7), 1000);
  const f = orderForecast({ name: "M", days }, ref);
  assert.equal(f.interval, 7);
  assert.equal(f.since, 14);
  assert.equal(f.status, "gecikti");
  days.set(addDays(ref, -7), 1000);
  assert.equal(orderForecast({ name: "M", days }, ref).status, "bekleniyor");
  assert.equal(orderForecast({ name: "N", days: new Map([[ref, 5]]) }, ref).status, "yetersiz_veri");
});

test("tahsilat riski puanı", () => {
  const clean = collectionRisk({ name: "A", limit: 1000, d0: 500, d31: 0, d61: 0, d90: 0, trend: 0 });
  assert.equal(clean.level, "dusuk");
  assert.equal(clean.score, 0);
  const bad = collectionRisk({ name: "B", limit: 1000, d0: 200, d31: 300, d61: 300, d90: 400, trend: -0.4 });
  assert.equal(bad.level, "yuksek");
  assert.ok(bad.reasons.length >= 3);
  assert.equal(collectionRisk({ name: "C", limit: 0, d0: 0, d31: 0, d61: 0, d90: 0, trend: null }).score, 0);
});
