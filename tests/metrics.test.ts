import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays } from "../src/lib/dates";
import { cashForecast, monthRun } from "../src/lib/metrics";

test("ay sonu tahmini geçen yılın dağılımını izler", () => {
  const daily = new Map<string, number>();
  // Geçen yıl her gün 100, bu yıl her gün 120 → tahmin = 31 × 120
  for (let i = 0; i < 31; i++) daily.set(addDays("2025-12-02", i), 100);
  for (let i = 0; i < 10; i++) daily.set(addDays("2026-12-01", i), 120);
  const r = monthRun(daily, "2026-12-10", 4000);
  assert.equal(r.days, 31);
  assert.equal(r.elapsed, 10);
  assert.equal(r.mtd, 1200);
  assert.ok(Math.abs(r.projection - 3720) < 1e-6);
  assert.equal(r.target, 4000);
});

test("nakit tahmini en düşük noktayı bulur", () => {
  const f = cashForecast({ today: "2026-12-11", start: 1000, avgDaily: 0, items: [{ dueDate: "2026-12-15", amount: -800 }, { dueDate: "2026-12-20", amount: 500 }] });
  assert.equal(f.points.length, 31);
  assert.equal(f.min.date, "2026-12-15");
  assert.equal(f.min.balance, 200);
});
