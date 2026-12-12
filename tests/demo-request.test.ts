import { test } from "node:test";
import assert from "node:assert/strict";
import { demoSchema, isAdminEmail } from "../src/lib/demo-request";

const ok = { name: "Ayşe Yılmaz", company: "Yayla Gıda", email: "ayse@yayla.com", phone: "0532 111 22 33", kvkk: "on" };

test("demo formu: geçerli talep kabul edilir", () => {
  assert.equal(demoSchema.safeParse(ok).success, true);
});

test("demo formu: aydınlatma onayı, telefon ve e-posta zorunlu", () => {
  assert.equal(demoSchema.safeParse({ ...ok, kvkk: undefined }).success, false);
  assert.equal(demoSchema.safeParse({ ...ok, phone: "123" }).success, false);
  assert.equal(demoSchema.safeParse({ ...ok, email: "yok" }).success, false);
});

test("ADMIN_EMAILS: büyük/küçük harf ve boşluk fark etmez, boşsa kimse yönetici değil", () => {
  const env = { ADMIN_EMAILS: " Abidin@Ornek.com , satis@ornek.com" };
  assert.equal(isAdminEmail("abidin@ornek.com", env), true);
  assert.equal(isAdminEmail("satis@ornek.com", env), true);
  assert.equal(isAdminEmail("baska@ornek.com", env), false);
  assert.equal(isAdminEmail("x@y.com", {}), false);
});
