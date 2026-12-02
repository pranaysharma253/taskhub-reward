/**
 * Pure validation helpers for the future advertiser-funded campaign workflow.
 * This module intentionally performs no DB writes and does not enable payment flows.
 */
export type CampaignDraftInput = {
  name: unknown;
  advertiserReference: unknown;
  budgetRupees: unknown;
};

export type ValidCampaignDraft = {
  name: string;
  advertiserReference: string;
  budgetPaise: bigint;
};

export type CampaignValidation =
  | { ok: true; value: ValidCampaignDraft }
  | { ok: false; errors: string[] };

/**
 * Convert an INR amount to integer paise without binary floating-point rounding.
 * The supported limit matches campaign draft validation (₹1 crore).
 */
export function rupeesToPaise(value: number): bigint {
  if (!Number.isFinite(value) || value <= 0 || value > 10_000_000) {
    throw new Error("Amount must be greater than ₹0 and no more than ₹1 crore");
  }

  const scaled = value * 100;
  const roundedPaise = Math.round(scaled);
  // Small tolerance only accommodates IEEE-754 representation (e.g. 0.29).
  if (!Number.isSafeInteger(roundedPaise) || Math.abs(scaled - roundedPaise) > 1e-7) {
    throw new Error("Amount cannot have more than two decimal places");
  }
  return BigInt(roundedPaise);
}

export function validateCampaignDraft(input: CampaignDraftInput): CampaignValidation {
  const errors: string[] = [];
  const name = typeof input.name === "string" ? input.name.trim() : "";
  const advertiserReference = typeof input.advertiserReference === "string"
    ? input.advertiserReference.trim()
    : "";
  const amount = typeof input.budgetRupees === "number" ? input.budgetRupees : Number(input.budgetRupees);

  if (name.length < 3 || name.length > 120) errors.push("Campaign name must be 3–120 characters.");
  if (advertiserReference.length < 2 || advertiserReference.length > 100) {
    errors.push("Advertiser reference must be 2–100 characters.");
  }
  if (!Number.isFinite(amount) || amount <= 0 || amount > 10_000_000) {
    errors.push("Budget must be greater than ₹0 and no more than ₹1 crore.");
  }

  let budgetPaise: bigint | null = null;
  if (Number.isFinite(amount) && amount > 0 && amount <= 10_000_000) {
    try {
      budgetPaise = rupeesToPaise(amount);
    } catch {
      errors.push("Budget cannot have more than two decimal places.");
    }
  }

  if (errors.length || budgetPaise === null) return { ok: false, errors };
  return {
    ok: true,
    value: { name, advertiserReference, budgetPaise },
  };
}
