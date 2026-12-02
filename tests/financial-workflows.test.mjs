import test from "node:test";
import assert from "node:assert/strict";
import { validateCampaignDraft, rupeesToPaise } from "../src/lib/financial/campaign-validation.ts";
import { validateRewardAllocation } from "../src/lib/financial/allocation-validation.ts";
import { transitionWithdrawal, validateWithdrawalRequest } from "../src/lib/financial/withdrawal-workflow.ts";
import { isJsonObject, normalizeHttpsEvidenceUrl } from "../src/lib/validation/request.ts";

test("campaign draft converts rupees to integer paise accurately", () => {
  const result = validateCampaignDraft({ name: "Launch campaign", advertiserReference: "ADV-01", budgetRupees: 1250.5 });
  assert.equal(result.ok, true);
  if (result.ok) assert.equal(result.value.budgetPaise, 125050n);
  assert.equal(rupeesToPaise(0.29), 29n);
  assert.equal(rupeesToPaise(9999999.99), 999999999n);
});

test("campaign draft rejects excessive decimal precision and invalid budgets", () => {
  assert.equal(validateCampaignDraft({ name: "Valid name", advertiserReference: "ADV", budgetRupees: 10.123 }).ok, false);
  assert.equal(validateCampaignDraft({ name: "Valid name", advertiserReference: "ADV", budgetRupees: -1 }).ok, false);
  assert.throws(() => rupeesToPaise(Number.POSITIVE_INFINITY));
  assert.throws(() => rupeesToPaise(1.005));
  assert.throws(() => rupeesToPaise(10_000_000.01));
});

test("allocation accepts funded campaigns within budget", () => {
  const result = validateRewardAllocation({
    campaignBudgetPaise: 100000n, alreadyAllocatedPaise: 25000n,
    rewardPerCompletionPaise: 500n, requestedCompletions: 100, campaignStatus: "funded",
  });
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.totalPaise, 50000n);
    assert.equal(result.remainingPaise, 25000n);
  }
});

test("allocation rejects over-budget and unsafe completion counts", () => {
  const base = { campaignBudgetPaise: 1000n, alreadyAllocatedPaise: 0n, rewardPerCompletionPaise: 100n, campaignStatus: "active" };
  assert.equal(validateRewardAllocation({ ...base, requestedCompletions: 11 }).ok, false);
  assert.equal(validateRewardAllocation({ ...base, requestedCompletions: Number.MAX_SAFE_INTEGER + 1 }).ok, false);
});

test("withdrawal validates amount against available ledger balance", () => {
  assert.equal(validateWithdrawalRequest({ amountPaise: 10000n, availablePaise: 10000n }).ok, true);
  const insufficient = validateWithdrawalRequest({ amountPaise: 10001n, availablePaise: 10000n });
  assert.equal(insufficient.ok, false);
});

test("withdrawal rejects invalid limits and illegal state transitions", () => {
  assert.equal(validateWithdrawalRequest({ amountPaise: 10000n, availablePaise: 50000n, minimumPaise: 20000n, maximumPaise: 10000n }).ok, false);
  assert.equal(transitionWithdrawal("requested", "paid").ok, false);
  assert.equal(transitionWithdrawal("processing", "paid").ok, true);
  assert.equal(transitionWithdrawal("unknown", "paid").ok, false);
});

test("withdrawal transition graph accepts only explicitly listed edges", () => {
  const allowed = {
    requested: ["review", "rejected", "cancelled"],
    review: ["approved", "rejected", "cancelled"],
    approved: ["processing", "rejected", "cancelled"],
    processing: ["paid", "failed", "disputed"],
    paid: ["reversed", "disputed"],
    rejected: [],
    cancelled: [],
    failed: ["review"],
    reversed: [],
    disputed: ["review", "reversed"],
  };
  const statuses = Object.keys(allowed);
  for (const current of statuses) {
    for (const next of statuses) {
      const decision = transitionWithdrawal(current, next);
      assert.equal(
        decision.ok,
        allowed[current].includes(next),
        `Unexpected transition result for ${current} -> ${next}`,
      );
    }
  }
});

test("withdrawal validation enforces inclusive minimum and maximum boundaries", () => {
  assert.equal(validateWithdrawalRequest({
    amountPaise: 10_000n,
    availablePaise: 100_000_000n,
  }).ok, true);
  assert.equal(validateWithdrawalRequest({
    amountPaise: 100_000_000n,
    availablePaise: 100_000_000n,
  }).ok, true);
  assert.equal(validateWithdrawalRequest({
    amountPaise: 9_999n,
    availablePaise: 100_000_000n,
  }).ok, false);
  assert.equal(validateWithdrawalRequest({
    amountPaise: 100_000_001n,
    availablePaise: 200_000_000n,
  }).ok, false);
});

test("withdrawal validation rejects negative available balances and invalid custom limits", () => {
  assert.equal(validateWithdrawalRequest({
    amountPaise: 10_000n,
    availablePaise: -1n,
  }).ok, false);
  assert.equal(validateWithdrawalRequest({
    amountPaise: 10_000n,
    availablePaise: 50_000n,
    minimumPaise: 0n,
    maximumPaise: 50_000n,
  }).ok, false);
});

test("request payload guard accepts plain JSON objects only", () => {
  assert.equal(isJsonObject({ status: "approved" }), true);
  assert.equal(isJsonObject(null), false);
  assert.equal(isJsonObject([]), false);
  assert.equal(isJsonObject("approved"), false);
  assert.equal(isJsonObject(12), false);
});

test("evidence URL validation accepts optional valid HTTPS URLs", () => {
  assert.deepEqual(normalizeHttpsEvidenceUrl(undefined), { ok: true, value: null });
  assert.deepEqual(normalizeHttpsEvidenceUrl("  "), { ok: true, value: null });
  assert.deepEqual(normalizeHttpsEvidenceUrl(" https://example.com/proof?id=1 "), {
    ok: true,
    value: "https://example.com/proof?id=1",
  });
});

test("evidence URL validation rejects malformed, unsafe, and oversized values", () => {
  for (const value of [42, "http://example.com", "https://", "https://user:pass@example.com", "not a url", "https://example.com"]) {
    if (value === "https://example.com") continue;
    assert.equal(normalizeHttpsEvidenceUrl(value).ok, false, String(value));
  }
  assert.equal(normalizeHttpsEvidenceUrl("https://example.com/" + "a".repeat(2048)).ok, false);
});
