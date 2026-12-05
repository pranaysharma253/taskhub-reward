export type DemoCreditGrantInput = {
  amount: number;
  note: string;
};

export type DemoCreditGrantValidation =
  | { ok: true; value: DemoCreditGrantInput }
  | { ok: false; error: string };

export function validateDemoCreditGrant(input: {
  amount?: unknown;
  note?: unknown;
}): DemoCreditGrantValidation {
  const amountText = typeof input.amount === "string"
    ? input.amount.trim()
    : typeof input.amount === "number" && Number.isFinite(input.amount)
      ? String(input.amount)
      : "";
  if (!/^\d{1,4}(?:\.\d{1,2})?$/.test(amountText)) {
    return { ok: false, error: "Enter an amount from ₹0.01 to ₹5,000.00 with up to two decimal places" };
  }
  const amount = Number(amountText);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 5000) {
    return { ok: false, error: "Enter an amount from ₹0.01 to ₹5,000.00 with up to two decimal places" };
  }
  const note = typeof input.note === "string" ? input.note.trim().slice(0, 160) : "";
  if (note.length < 3) {
    return { ok: false, error: "Please provide a short reason for this reward-credit grant" };
  }
  return { ok: true, value: { amount, note } };
}
