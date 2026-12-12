import test from "node:test";
import assert from "node:assert/strict";

import {
  amountsMatch,
  isValidEmail,
  isValidOptionalEmail,
  isValidPhone,
  isValidSantimPayPhone,
  normalizeProviderStatus,
  toMinorUnits,
} from "../utils/paymentUtils.js";

test("toMinorUnits validates ETB amounts without floating point rounding", () => {
  assert.equal(toMinorUnits("250"), 25000);
  assert.equal(toMinorUnits("1.05"), 105);
  assert.equal(toMinorUnits("0.99"), null);
  assert.equal(toMinorUnits("-1"), null);
  assert.equal(toMinorUnits("1.001"), null);
  assert.equal(toMinorUnits("10000000"), 1000000000);
  assert.equal(toMinorUnits("10000000.01"), null);
});

test("amountsMatch compares normalized decimal amounts", () => {
  assert.equal(amountsMatch("250.00", 250), true);
  assert.equal(amountsMatch("250.01", 250), false);
  assert.equal(amountsMatch("invalid", 250), false);
});

test("normalizeProviderStatus handles both documented callback field casings", () => {
  assert.equal(normalizeProviderStatus({ status: "COMPLETED" }), "COMPLETED");
  assert.equal(normalizeProviderStatus({ Status: "FAILED" }), "FAILED");
});

test("donation contact values are validated before storage or delivery", () => {
  assert.equal(isValidEmail("donor@example.org"), true);
  assert.equal(isValidEmail("not-an-email"), false);
  assert.equal(isValidOptionalEmail(undefined), true);
  assert.equal(isValidOptionalEmail(""), true);
  assert.equal(isValidOptionalEmail("not-an-email"), false);
  assert.equal(isValidPhone("+251911234567"), true);
  assert.equal(isValidPhone("0911234567"), false);
  assert.equal(isValidSantimPayPhone("+251901302252"), true);
  assert.equal(isValidSantimPayPhone("+12025550123"), false);
});
