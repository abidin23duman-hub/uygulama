import { test } from "node:test";
import assert from "node:assert/strict";
import { SECTOR_IDS, SECTORS, sectorChannel, sectorOf, channelsFor, pointWord } from "../src/lib/sectors";
import { rowsToSales } from "../src/lib/import";

test("her sektörün tanımı eksiksiz", () => {
  assert.equal(SECTOR_IDS.length, 10);
  for (const id of SECTOR_IDS) {
    const s = SECTORS[id];
    assert.equal(s.id, id);
    const labels = channelsFor(s).map((c) => c.label);
    assert.equal(new Set(labels).size, 3, `${id}: kanal adları farklı olmalı`);
    for (const ch of ["zincir", "yerel", "horeca"] as const) {
      assert.ok(s.demo.customers.some((c) => c[1] === ch), `${id}: ${ch} yuvasında örnek müşteri yok`);
      assert.equal(sectorChannel(s, s.channels[ch]), ch, `${id}: ${s.channels[ch]} kendi kanalına eşleşmeli`);
    }
    assert.ok(s.demo.products.length >= 8 && s.demo.suppliers.length >= 3 && s.demo.competitors.length >= 3);
    assert.ok(Math.abs(s.demo.mix.reduce((a, b) => a + b, 0) - 1) < 0.01, `${id}: kanal payları toplamı 1 olmalı`);
    if (s.modules.skt) assert.ok(s.sktLabel && s.sktAdvice[0], `${id}: SKT metinleri eksik`);
  }
});

test("bilinmeyen sektör gıdaya düşer, terimler", () => {
  assert.equal(sectorOf("yok").id, "gida");
  assert.equal(sectorOf(null).id, "gida");
  assert.equal(SECTORS.market.party.one, "Şube");
  assert.equal(pointWord(SECTORS.market), "mağaza");
  assert.equal(pointWord(SECTORS.ilac), "eczane");
});

test("sektör kanal adlarıyla satış dosyası okunur", () => {
  const ilac = SECTORS.ilac;
  const r = rowsToSales([["tarih", "kanal", "tutar", "müşteri"], ["2026-12-01", "Eczane", "1.250,00", "Hayat Eczanesi"], ["2026-12-01", "hastane", "900", "Şehir Hastanesi"], ["2026-12-01", "Medikal", "100", "Tıp Merkezi"], ["2026-12-01", "Bayi", "100", "X"]], (v) => sectorChannel(ilac, v));
  assert.deepEqual(r.rows.map((x) => x.channel), ["yerel", "zincir", "horeca"]);
  assert.equal(r.errors.length, 1);
  const m = rowsToSales([["tarih", "mağaza tipi", "tutar", "şube"], ["2026-12-01", "Ekspres mağaza", "500", "Sahil Ekspres"]], (v) => sectorChannel(SECTORS.market, v));
  assert.equal(m.rows[0].channel, "horeca");
  assert.equal(m.rows[0].customer, "Sahil Ekspres");
});
