import { test } from "node:test";
import assert from "node:assert/strict";
import { rowsToCompetitorPrices, supplierPriceChanges } from "../src/lib/market";

const P = [{ id: "p1", name: "Ayçiçek yağı 5 L", code: "Y5" }, { id: "p2", name: "Un 25 kg", code: null }];

test("rakip fiyat tablosu ürün adı veya koduyla eşleşir", () => {
  const r = rowsToCompetitorPrices([
    ["Tarih", "Ürün", "Rakip", "Market", "Fiyat"],
    ["10.12.2026", "y5", "Rakip A", "Çınar Market", "529,90"],
    ["", "UN 25 KG", "Rakip B", "", "799"],
    ["", "Pirinç", "Rakip B", "", "100"],
    ["", "Un 25 kg", "", "", "100"],
    ["01.01.2030", "Un 25 kg", "X", "", "100"],
  ], P, "2026-12-11");
  assert.deepEqual(r.rows, [
    { productId: "p1", competitor: "Rakip A", store: "Çınar Market", price: 529.9, observedOn: "2026-12-10" },
    { productId: "p2", competitor: "Rakip B", store: undefined, price: 799, observedOn: "2026-12-11" },
  ]);
  assert.deepEqual(r.errors.map((e) => e.line), [4, 5, 6]);
  assert.equal(rowsToCompetitorPrices([["a", "b"]], P, "2026-12-11").errors.length, 1);
});

test("alış fiyatı değişimi son iki farklı günü karşılaştırır", () => {
  const c = supplierPriceChanges([
    { date: "2026-11-01", productId: "p1", supplier: "T", qty: 10, amount: 4000 },
    { date: "2026-12-01", productId: "p1", supplier: "T", qty: 10, amount: 4400 },
    { date: "2026-12-01", productId: "p1", supplier: "T", qty: 10, amount: 4600 },
    { date: "2026-12-05", productId: "p2", supplier: "U", qty: 5, amount: 500 },
  ]);
  assert.equal(c.length, 1);
  assert.equal(c[0].prev, 400);
  assert.equal(c[0].last, 450);
  assert.ok(Math.abs(c[0].change - 0.125) < 1e-9);
});
