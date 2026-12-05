// Referral reward rules. Rewards are demo reward credits in the simulated ledger (non-cash).
export const REFERRAL_REWARD_RUPEES = 200;
export const REFERRAL_REWARD_NOTE = "Referral reward: invited member's first task approved; non-cash credit";

export const REFERRAL_MILESTONE_TARGET = 10;
export const REFERRAL_MILESTONE_RUPEES = 400;
export const REFERRAL_MILESTONE_NOTE = "Referral milestone bonus: 10 invited members rewarded; non-cash credit";

/** True once the referrer has enough rewarded referrals to earn the one-time milestone bonus. */
export function isMilestoneReached(rewardedReferrals: number): boolean {
  return rewardedReferrals >= REFERRAL_MILESTONE_TARGET;
}

export type ReferralRewardInput = {
  inviterUserId: string | null | undefined;
  invitedUserId: string;
};

/** Returns true only when a referrer exists and is a different account from the invited user. */
export function isReferralRewardEligible({ inviterUserId, invitedUserId }: ReferralRewardInput): boolean {
  if (!inviterUserId) return false;
  return inviterUserId !== invitedUserId;
}

type Sql = (strings: TemplateStringsArray, ...values: unknown[]) => Promise<Record<string, unknown>[]>;

/**
 * Posts the referral reward inside the caller's transaction. Safe to call on every approval:
 * the unique index uq_ledger_referral_per_invitee makes it post at most once per invited user.
 * Also posts the one-time milestone bonus when the referrer reaches 10 rewarded referrals.
 * Returns true if a new reward entry was created.
 */
export async function postReferralReward(tx: Sql, invitedUserId: string): Promise<boolean> {
  const [invitee] = await tx`SELECT referred_by FROM public.user_profiles WHERE user_id = ${invitedUserId}::uuid`;
  const code = invitee?.referred_by as string | null | undefined;
  if (!code) return false;
  const [inviter] = await tx`SELECT user_id FROM public.user_profiles WHERE referral_code = ${code} LIMIT 1`;
  const inviterUserId = inviter?.user_id as string | undefined;
  if (!isReferralRewardEligible({ inviterUserId, invitedUserId })) return false;
  // Serialize concurrent approvals for the same referrer so the milestone count is never missed.
  await tx`SELECT user_id FROM public.user_profiles WHERE user_id = ${inviterUserId as string}::uuid FOR UPDATE`;
  const inserted = await tx`INSERT INTO public.reward_ledger (user_id, entry_type, amount, source_referred_user_id, note)
    VALUES (${inviterUserId as string}::uuid, 'referral_reward', ${REFERRAL_REWARD_RUPEES}, ${invitedUserId}::uuid, ${REFERRAL_REWARD_NOTE})
    ON CONFLICT (source_referred_user_id) WHERE entry_type = 'referral_reward' DO NOTHING
    RETURNING id`;
  if (inserted.length === 0) return false;
  const [count] = await tx`SELECT COUNT(*)::int AS rewarded FROM public.reward_ledger WHERE user_id = ${inviterUserId as string}::uuid AND entry_type = 'referral_reward'`;
  if (isMilestoneReached((count?.rewarded as number) ?? 0)) {
    await tx`INSERT INTO public.reward_ledger (user_id, entry_type, amount, note)
      VALUES (${inviterUserId as string}::uuid, 'referral_milestone', ${REFERRAL_MILESTONE_RUPEES}, ${REFERRAL_MILESTONE_NOTE})
      ON CONFLICT (user_id) WHERE entry_type = 'referral_milestone' DO NOTHING`;
  }
  return true;
}
