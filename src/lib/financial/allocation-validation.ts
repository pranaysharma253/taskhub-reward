/** Pure allocation rules. No DB writes, payment execution, or balance mutations. */
export type AllocationRequest = {
  campaignBudgetPaise: bigint;
  alreadyAllocatedPaise: bigint;
  rewardPerCompletionPaise: bigint;
  requestedCompletions: number;
  campaignStatus: string;
};

export type AllocationResult =
  | { ok: true; totalPaise: bigint; completions: number; remainingPaise: bigint }
  | { ok: false; errors: string[] };

export function validateRewardAllocation(input: AllocationRequest): AllocationResult {
  const errors: string[] = [];
  if (input.campaignStatus !== "funded" && input.campaignStatus !== "active") {
    errors.push("Campaign must be funded or active before allocation.");
  }
  if (input.campaignBudgetPaise <= 0n) errors.push("Campaign budget must be positive.");
  if (input.alreadyAllocatedPaise < 0n || input.alreadyAllocatedPaise > input.campaignBudgetPaise) {
    errors.push("Existing allocation is outside the campaign budget.");
  }
  if (input.rewardPerCompletionPaise <= 0n) errors.push("Reward per completion must be positive.");
  if (!Number.isSafeInteger(input.requestedCompletions) || input.requestedCompletions < 1 || input.requestedCompletions > 100_000) {
    errors.push("Completion count must be an integer between 1 and 100,000.");
  }
  if (errors.length) return { ok: false, errors };
  const totalPaise = input.rewardPerCompletionPaise * BigInt(input.requestedCompletions);
  const remainingPaise = input.campaignBudgetPaise - input.alreadyAllocatedPaise;
  if (totalPaise > remainingPaise) return { ok: false, errors: ["Allocation exceeds remaining campaign budget."] };
  return { ok: true, totalPaise, completions: input.requestedCompletions, remainingPaise: remainingPaise - totalPaise };
}
