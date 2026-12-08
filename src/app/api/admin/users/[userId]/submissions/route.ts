import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-user";
import { validateAdminSubmission } from "@/lib/admin-submissions/validation";

export const dynamic = "force-dynamic";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Lets an administrator add a submission record for a member. The record is labelled "Added by admin",
// carries the admin's reason, and is written to the audit log. An approved record credits the task's
// reward once, exactly like a normal approval.
export async function POST(request: NextRequest, context: { params: Promise<{ userId: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const { userId } = await context.params;
  if (!uuidPattern.test(userId)) return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const payload = body as Record<string, unknown>;
  const validated = validateAdminSubmission({ taskId: payload.taskId, status: payload.status, reason: payload.reason });
  if (!validated.ok) return NextResponse.json({ error: validated.error }, { status: 400 });
  const { taskId, status, reason } = validated.value;
  const note = "Added by admin: " + reason;

  try {
    const result = await db.begin(async tx => {
      const [member] = await tx`SELECT id FROM neon_auth."user" WHERE id = ${userId}::uuid LIMIT 1`;
      if (!member) throw new Error("USER_NOT_FOUND");
      const [task] = await tx`SELECT id, reward_amount FROM public.tasks WHERE id = ${taskId}::uuid LIMIT 1`;
      if (!task) throw new Error("TASK_NOT_FOUND");

      const [submission] = await tx`INSERT INTO public.task_submissions (task_id, user_id, status, reviewed_at, reviewed_by, review_note)
        VALUES (${taskId}::uuid, ${userId}::uuid, ${status}::text,
          CASE WHEN ${status}::text = 'pending' THEN NULL ELSE now() END,
          CASE WHEN ${status}::text = 'pending' THEN NULL ELSE ${admin.id}::uuid END,
          ${note})
        ON CONFLICT (task_id, user_id) DO NOTHING
        RETURNING id, status`;
      if (!submission) throw new Error("DUPLICATE");

      const reward = status === "approved" ? Number(task.reward_amount) : 0;
      if (reward > 0) {
        await tx`INSERT INTO public.reward_ledger (user_id, entry_type, amount, source_submission_id, note)
          VALUES (${userId}::uuid, 'task_reward', ${reward}, ${submission.id}::uuid, 'Task reward approved; non-cash credit')
          ON CONFLICT (source_submission_id, entry_type) DO NOTHING`;
      }
      await tx`INSERT INTO public.admin_audit_log (actor_user_id, action, entity_type, entity_id, metadata)
        VALUES (${admin.id}::uuid, 'submission.admin_added', 'submission', ${submission.id}::uuid,
          ${JSON.stringify({ memberId: userId, taskId, status, reason, reward })}::jsonb)`;
      return { submission: { id: submission.id, status: submission.status }, reward };
    });
    return NextResponse.json({ success: true, ...result }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "USER_NOT_FOUND") return NextResponse.json({ error: "Member not found" }, { status: 404 });
    if (message === "TASK_NOT_FOUND") return NextResponse.json({ error: "Task not found" }, { status: 404 });
    if (message === "DUPLICATE") return NextResponse.json({ error: "This member already has a submission for that task" }, { status: 409 });
    throw error;
  }
}
