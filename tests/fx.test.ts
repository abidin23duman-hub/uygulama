import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { businessDays, parseTcmbXml, tcmbUrl } from "../src/lib/fx";

test("TCMB XML okunur, birim ve eksik değerler doğru işlenir", () => {
  const r = parseTcmbXml(readFileSync(new URL("./fixtures/tcmb.xml", import.meta.url), "utf8"))!;
  assert.equal(r.date, "2026-12-11");
  assert.deepEqual(r.rates.map((x) => x.code), ["USD", "EUR", "JPY"]); // XDR satış kuru boş, atlanır
  assert.equal(r.rates[0].selling, 42.7781);
  assert.ok(Math.abs(r.rates[2].buying - 0.274567) < 1e-9); // 100 birim
  assert.equal(parseTcmbXml("<html>hata</html>"), null);
});

test("arşiv adresi ve iş günleri", () => {
  assert.equal(tcmbUrl("2026-03-05"), "https://www.tcmb.gov.tr/kurlar/202603/05032026.xml");
  assert.deepEqual(businessDays("2026-12-14", 4), ["2026-12-11", "2026-12-14"]); // Cuma, Pazartesi
});
