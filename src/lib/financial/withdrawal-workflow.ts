/** Pure withdrawal state transitions and validation (draft only). */
export type WithdrawalStatus = "requested" | "review" | "approved" | "processing" | "paid" | "rejected" | "cancelled" | "failed" | "reversed" | "disputed";
export type WithdrawalDecision = { ok: true; next: WithdrawalStatus } | { ok: false; error: string };

const transitions: Record<WithdrawalStatus, WithdrawalStatus[]> = {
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

const withdrawalStatuses = new Set<WithdrawalStatus>(Object.keys(transitions) as WithdrawalStatus[]);

/** Reject unknown persisted/API states instead of throwing on an undefined transition list. */
export function transitionWithdrawal(current: WithdrawalStatus, next: WithdrawalStatus): WithdrawalDecision {
  if (!withdrawalStatuses.has(current) || !withdrawalStatuses.has(next)) {
    return { ok: false, error: "Unknown withdrawal status." };
  }
  if (!transitions[current].includes(next)) {
    return { ok: false, error: `Invalid withdrawal transition: ${current} -> ${next}` };
  }
  return { ok: true, next };
}

export type WithdrawalRequestInput = {
  amountPaise: bigint;
  /** Must be derived server-side from the authoritative ledger inside the same DB transaction that reserves funds. */
  availablePaise: bigint;
  minimumPaise?: bigint;
  maximumPaise?: bigint;
};

export function validateWithdrawalRequest(
  input: WithdrawalRequestInput,
): { ok: true; amountPaise: bigint } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const minimum = input.minimumPaise ?? 10_000n;
  const maximum = input.maximumPaise ?? 100_000_000n;

  if (minimum <= 0n || maximum < minimum) errors.push("Withdrawal limits are invalid.");
  if (input.amountPaise <= 0n) errors.push("Withdrawal amount must be positive.");
  if (input.amountPaise < minimum) errors.push("Withdrawal is below the minimum amount.");
  if (input.amountPaise > maximum) errors.push("Withdrawal exceeds the maximum amount.");
  if (input.availablePaise < 0n || input.amountPaise > input.availablePaise) {
    errors.push("Insufficient available balance.");
  }

  return errors.length
    ? { ok: false, errors }
    : { ok: true, amountPaise: input.amountPaise };
}
