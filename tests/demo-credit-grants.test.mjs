import test from "node:test";
import assert from "node:assert/strict";
import { validateDemoCreditGrant } from "../src/lib/demo-credits/validation.ts";

test("accepts valid demo-credit grants with decimal amounts", () => {
  assert.deepEqual(validateDemoCreditGrant({ amount: "1.10", note: "QA test" }), {
    ok: true, value: { amount: 1.1, note: "QA test" },
  });
  assert.deepEqual(validateDemoCreditGrant({ amount: "5000", note: "Initial QA credits" }), {
    ok: true, value: { amount: 5000, note: "Initial QA credits" },
  });
});

test("rejects invalid demo-credit amounts", () => {
  for (const amount of ["0", "-1", "5000.01", "1.001", "1e2", "NaN", "", "01.00.1"]) {
    assert.equal(validateDemoCreditGrant({ amount, note: "QA test" }).ok, false, amount);
  }
  assert.equal(validateDemoCreditGrant({ amount: 1.1, note: "QA test" }).ok, true);
});

test("requires a meaningful grant reason and limits its length", () => {
  assert.equal(validateDemoCreditGrant({ amount: "10", note: "  " }).ok, false);
  const long = validateDemoCreditGrant({ amount: "10", note: "x".repeat(200) });
  assert.equal(long.ok, true);
  if (long.ok) assert.equal(long.value.note.length, 160);
});
