import test from "node:test";
import assert from "node:assert/strict";
import { REFERRAL_REWARD_RUPEES, isReferralRewardEligible, postReferralReward } from "../src/lib/referrals/reward.ts";

test("referral reward is Rs 200", () => {
  assert.equal(REFERRAL_REWARD_RUPEES, 200);
});

test("eligibility requires a different inviter", () => {
  assert.equal(isReferralRewardEligible({ inviterUserId: "a", invitedUserId: "b" }), true);
  assert.equal(isReferralRewardEligible({ inviterUserId: "a", invitedUserId: "a" }), false);
  assert.equal(isReferralRewardEligible({ inviterUserId: null, invitedUserId: "b" }), false);
});

function fakeTx({ referredBy, inviterId, alreadyRewarded }) {
  const inserts = [];
  const tx = async (strings, ...values) => {
    const q = strings.join("?");
    if (q.includes("SELECT referred_by")) return [{ referred_by: referredBy }];
    if (q.includes("SELECT user_id FROM public.user_profiles WHERE referral_code")) return inviterId ? [{ user_id: inviterId }] : [];
    if (q.includes("INSERT INTO public.reward_ledger")) {
      if (alreadyRewarded) return [];
      inserts.push(values);
      return [{ id: "ledger-1" }];
    }
    throw new Error("unexpected query: " + q);
  };
  return { tx, inserts };
}

test("posts Rs 200 to the inviter once", async () => {
  const { tx, inserts } = fakeTx({ referredBy: "ABCD1234", inviterId: "inviter", alreadyRewarded: false });
  assert.equal(await postReferralReward(tx, "invitee"), true);
  assert.equal(inserts.length, 1);
  assert.ok(inserts[0].includes(200));
  assert.ok(inserts[0].includes("inviter"));
});

test("does not post twice, without a code, or for self-referral", async () => {
  assert.equal(await postReferralReward(fakeTx({ referredBy: "ABCD1234", inviterId: "inviter", alreadyRewarded: true }).tx, "invitee"), false);
  assert.equal(await postReferralReward(fakeTx({ referredBy: null, inviterId: "inviter" }).tx, "invitee"), false);
  assert.equal(await postReferralReward(fakeTx({ referredBy: "ABCD1234", inviterId: "invitee" }).tx, "invitee"), false);
});
