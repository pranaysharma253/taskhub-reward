export const ADMIN_SUBMISSION_STATUSES = ["pending", "approved", "rejected"] as const;
export type AdminSubmissionStatus = (typeof ADMIN_SUBMISSION_STATUSES)[number];

export type AdminSubmissionInput = {
  taskId: string;
  status: AdminSubmissionStatus;
  reason: string;
};

export type AdminSubmissionValidation =
  | { ok: true; value: AdminSubmissionInput }
  | { ok: false; error: string };

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Validates an administrator adding a submission record on behalf of a member. */
export function validateAdminSubmission(input: { taskId?: unknown; status?: unknown; reason?: unknown }): AdminSubmissionValidation {
  if (typeof input.taskId !== "string" || !uuidPattern.test(input.taskId)) {
    return { ok: false, error: "Choose a task" };
  }
  if (typeof input.status !== "string" || !(ADMIN_SUBMISSION_STATUSES as readonly string[]).includes(input.status)) {
    return { ok: false, error: "Status must be pending, approved or rejected" };
  }
  const reason = typeof input.reason === "string" ? input.reason.trim().slice(0, 160) : "";
  if (reason.length < 3) {
    return { ok: false, error: "Please provide a short reason for adding this submission" };
  }
  return { ok: true, value: { taskId: input.taskId, status: input.status as AdminSubmissionStatus, reason } };
}
