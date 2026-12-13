import { test } from "node:test";
import assert from "node:assert/strict";
import { aiEnabled, aiGate, aiModel, aiPlanOk, dailyLimit } from "../src/lib/ai/config";

test("yapay zekâ anahtarı ve model", () => {
  assert.equal(aiEnabled({}), false);
  assert.equal(aiEnabled({ ANTHROPIC_API_KEY: "  " }), false);
  assert.equal(aiEnabled({ ANTHROPIC_API_KEY: '"sk-ant-x"' }), true);
  assert.equal(aiModel({}), "claude-opus-5-5");
  assert.equal(aiModel({ AI_MODEL: "claude-sonnet-5-5" }), "claude-sonnet-5-5");
});

test("paket kuralı: Profesyonel, Kurumsal ve deneme", () => {
  assert.equal(aiPlanOk({ plan: "baslangic" }, { state: "active" }), false);
  assert.equal(aiPlanOk({ plan: "baslangic" }, { state: "trial" }), true);
  assert.equal(aiPlanOk({ plan: "profesyonel" }, { state: "active" }), true);
  assert.equal(aiPlanOk({ plan: "kurumsal" }, { state: "grace" }), true);
  assert.deepEqual(aiGate({ plan: "baslangic" }, { state: "active" }, { ANTHROPIC_API_KEY: "k" }), { ok: false, reason: "plan" });
  assert.deepEqual(aiGate({ plan: "kurumsal" }, { state: "active" }, {}), { ok: false, reason: "key" });
  assert.deepEqual(aiGate({ plan: "kurumsal" }, { state: "active" }, { ANTHROPIC_API_KEY: "k" }), { ok: true });
});

test("günlük sınırlar", () => {
  assert.equal(dailyLimit("soru", {}), 60);
  assert.equal(dailyLimit("soru", { AI_DAILY_LIMIT: "0" }), 0);
  assert.equal(dailyLimit("soru", { AI_DAILY_LIMIT: "abc" }), 60);
  assert.equal(dailyLimit("belge", { AI_DAILY_LIMIT_BELGE: "20" }), 20);
});
