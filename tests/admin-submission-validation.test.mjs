import test from "node:test";
import assert from "node:assert/strict";
import { validateAdminSubmission } from "../src/lib/admin-submissions/validation.ts";

const taskId = "265dcbf2-0b3d-47a7-aea8-431796e99afa";

test("accepts pending, approved and rejected with a reason", () => {
  for (const status of ["pending", "approved", "rejected"]) {
    const result = validateAdminSubmission({ taskId, status, reason: "  Completed offline  " });
    assert.equal(result.ok, true);
    assert.deepEqual(result.value, { taskId, status, reason: "Completed offline" });
  }
});

test("rejects unknown status, bad task id and missing reason", () => {
  assert.equal(validateAdminSubmission({ taskId, status: "paid", reason: "ok ok" }).ok, false);
  assert.equal(validateAdminSubmission({ taskId: "not-a-uuid", status: "approved", reason: "ok ok" }).ok, false);
  assert.equal(validateAdminSubmission({ taskId, status: "approved", reason: "  " }).ok, false);
  assert.equal(validateAdminSubmission({ taskId, status: "approved", reason: "ab" }).ok, false);
  assert.equal(validateAdminSubmission({}).ok, false);
});

test("trims the reason to 160 characters", () => {
  const result = validateAdminSubmission({ taskId, status: "pending", reason: "x".repeat(400) });
  assert.equal(result.ok, true);
  assert.equal(result.value.reason.length, 160);
});
