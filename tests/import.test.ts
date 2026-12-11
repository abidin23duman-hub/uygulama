import { test } from "node:test";
import assert from "node:assert/strict";
import { parseAmount, parseChannel, parseDate, rowsToSales } from "../src/lib/import";

test("tutarlar Türkçe ve İngilizce yazımla okunur", () => {
  assert.equal(parseAmount("1.234,56"), 1234.56);
  assert.equal(parseAmount("1,234.56"), 1234.56);
  assert.equal(parseAmount("1.234.567"), 1234567);
  assert.equal(parseAmount("125.400,00 ₺"), 125400);
  assert.equal(parseAmount("12,5"), 12.5);
  assert.equal(parseAmount(""), null);
});

test("tarihler", () => {
  assert.equal(parseDate("2026-12-10"), "2026-12-10");
  assert.equal(parseDate("10.12.2026"), "2026-12-10");
  assert.equal(parseDate("31.02.2026"), null);
});

test("kanallar", () => {
  assert.equal(parseChannel("Zincir market"), "zincir");
  assert.equal(parseChannel("HORECA"), "horeca");
  assert.equal(parseChannel("İnternet"), null);
});

test("başlıklı tablo ve hatalı satırlar", () => {
  const r = rowsToSales([
    ["Tarih", "Kanal", "Tutar", "Müşteri"],
    ["10.12.2026", "Yerel market", "18.950,50", "Çınar Market"],
    ["xx", "Yerel market", "10", ""],
    ["2026-12-10", "Online", "10", ""],
  ]);
  assert.equal(r.rows.length, 1);
  assert.deepEqual(r.rows[0], { date: "2026-12-10", channel: "yerel", amount: 18950.5, customer: "Çınar Market", product: undefined, cost: undefined });
  assert.equal(r.errors.length, 2);
});
