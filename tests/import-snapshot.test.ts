import test from "node:test";
import assert from "node:assert/strict";
import { rowsToReceivables, rowsToStock } from "../src/lib/import-snapshot";

test("yaşlandırma kovaları okunur, toplam satırı atlanır", () => {
  const r = rowsToReceivables([["Cari Adı", "0 - 30", "31-60", "61-90", "90+"], ["A Market", "1.000,50", "", 200, "-"], ["GENEL TOPLAM", 1000.5, 0, 200, 0]], "2027-01-01");
  assert.equal(r.errors.length, 0);
  assert.deepEqual(r.rows, [{ customer: "A Market", d0_30: 1000.5, d31_60: 0, d61_90: 200, d90: 0 }]);
});

test("fatura listesi yaşa göre kovalara ayrılır", () => {
  const r = rowsToReceivables([["müşteri", "fatura tarihi", "kalan tutar"], ["B", "25.12.2026", 10], ["B", "15.11.2026", 20], ["B", "2026-10-15", 30], ["B", "01.01.2026", 40]], "2027-01-01");
  assert.deepEqual(r.rows[0], { customer: "B", d0_30: 10, d31_60: 20, d61_90: 30, d90: 40 });
});

test("eksik kova sütunu reddedilir", () => {
  assert.equal(rowsToReceivables([["müşteri", "0-30"], ["A", 1]], "2027-01-01").errors.length, 1);
});

test("stok partileri okunur; tarihsiz satır hata verir", () => {
  const r = rowsToStock([["Stok Adı", "SKT", "Miktar", "Birim Maliyet"], ["Süt 1L", "15.02.2027", 100, "25,5"], ["Tuz", "", 5, 1]]);
  assert.deepEqual(r.rows, [{ product: "Süt 1L", lot: "-", expiry: "2027-02-15", qty: 100, value: 2550 }]);
  assert.equal(r.errors[0].line, 3);
});
