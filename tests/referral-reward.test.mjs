import test from "node:test";
import assert from "node:assert/strict";
import { REFERRAL_REWARD_RUPEES, REFERRAL_MILESTONE_RUPEES, REFERRAL_MILESTONE_TARGET, isMilestoneReached, isReferralRewardEligible, postReferralReward } from "../src/lib/referrals/reward.ts";

test("referral reward is Rs 200", () => {
  assert.equal(REFERRAL_REWARD_RUPEES, 200);
});

test("eligibility requires a different inviter", () => {
  assert.equal(isReferralRewardEligible({ inviterUserId: "a", invitedUserId: "b" }), true);
  assert.equal(isReferralRewardEligible({ inviterUserId: "a", invitedUserId: "a" }), false);
  assert.equal(isReferralRewardEligible({ inviterUserId: null, invitedUserId: "b" }), false);
});

function fakeTx({ referredBy, inviterId, alreadyRewarded, rewardedCount = 1 }) {
  const inserts = [];
  const tx = async (strings, ...values) => {
    const q = strings.join("?");
    if (q.includes("SELECT referred_by")) return [{ referred_by: referredBy }];
    if (q.includes("SELECT user_id FROM public.user_profiles WHERE referral_code")) return inviterId ? [{ user_id: inviterId }] : [];
    if (q.includes("FOR UPDATE")) return [{ user_id: inviterId }];
    if (q.includes("COUNT(*)::int AS rewarded")) return [{ rewarded: rewardedCount }];
    if (q.includes("'referral_milestone'")) { inserts.push(["milestone", ...values]); return []; }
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
  assert.equal(inserts.length, 1, "no milestone bonus before 10 rewarded referrals");
  assert.ok(inserts[0].includes(200));
  assert.ok(inserts[0].includes("inviter"));
});

test("does not post twice, without a code, or for self-referral", async () => {
  assert.equal(await postReferralReward(fakeTx({ referredBy: "ABCD1234", inviterId: "inviter", alreadyRewarded: true }).tx, "invitee"), false);
  assert.equal(await postReferralReward(fakeTx({ referredBy: null, inviterId: "inviter" }).tx, "invitee"), false);
  assert.equal(await postReferralReward(fakeTx({ referredBy: "ABCD1234", inviterId: "invitee" }).tx, "invitee"), false);
});

test("milestone is Rs 400 at 10 rewarded referrals", () => {
  assert.equal(REFERRAL_MILESTONE_RUPEES, 400);
  assert.equal(REFERRAL_MILESTONE_TARGET, 10);
  assert.equal(isMilestoneReached(9), false);
  assert.equal(isMilestoneReached(10), true);
});

test("posts the Rs 400 milestone bonus when the 10th referral is rewarded", async () => {
  const { tx, inserts } = fakeTx({ referredBy: "ABCD1234", inviterId: "inviter", alreadyRewarded: false, rewardedCount: 10 });
  assert.equal(await postReferralReward(tx, "invitee"), true);
  const milestone = inserts.find((i) => i[0] === "milestone");
  assert.ok(milestone, "milestone bonus posted");
  assert.ok(milestone.includes(400));
});

test("no milestone bonus at 9 referrals or on a duplicate approval", async () => {
  const nine = fakeTx({ referredBy: "ABCD1234", inviterId: "inviter", alreadyRewarded: false, rewardedCount: 9 });
  await postReferralReward(nine.tx, "invitee");
  assert.equal(nine.inserts.some((i) => i[0] === "milestone"), false);
  const dup = fakeTx({ referredBy: "ABCD1234", inviterId: "inviter", alreadyRewarded: true, rewardedCount: 10 });
  await postReferralReward(dup.tx, "invitee");
  assert.equal(dup.inserts.some((i) => i[0] === "milestone"), false);
});
