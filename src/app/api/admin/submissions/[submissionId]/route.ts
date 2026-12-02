import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-user";
import { isJsonObject } from "@/lib/validation/request";
import { postReferralReward } from "@/lib/referrals/reward";

export async function PATCH(request: NextRequest, context: { params: Promise<{ submissionId: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const { submissionId } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionId)) {
    return NextResponse.json({ error: "Invalid submission ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  if (!isJsonObject(body)) return NextResponse.json({ error: "Request body must be a JSON object" }, { status: 400 });

  const status = body.status === "approved" || body.status === "rejected" ? body.status : null;
  if (!status) return NextResponse.json({ error: "Choose approved or rejected" }, { status: 400 });
  if (body.note !== undefined && body.note !== null && typeof body.note !== "string") {
    return NextResponse.json({ error: "Review note must be a string" }, { status: 400 });
  }
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 1000) : "";

  const [own] = await db`SELECT 1 FROM public.task_submissions WHERE id=${submissionId}::uuid AND user_id=${admin.id}::uuid LIMIT 1`;
  if (own) return NextResponse.json({ error: "You cannot review your own submission" }, { status: 403 });

  try {
    const result = await db.begin(async tx => {
      const [submission] = await tx`UPDATE public.task_submissions SET status=${status},reviewed_at=now(),reviewed_by=${admin.id}::uuid,review_note=${note} WHERE id=${submissionId}::uuid AND status='pending' AND user_id <> ${admin.id}::uuid RETURNING id,user_id,task_id`;
      if (!submission) {
        const [ownPending] = await tx`SELECT id FROM public.task_submissions WHERE id=${submissionId}::uuid AND user_id=${admin.id}::uuid AND status='pending' LIMIT 1`;
        return ownPending ? { kind: "self" as const } : null;
      }
      if (status === "approved") {
        await tx`INSERT INTO public.reward_ledger (user_id,entry_type,amount,source_submission_id,note) SELECT ${submission.user_id}::uuid,'task_reward',t.reward_amount,${submission.id}::uuid,'Simulated task reward; no cash value' FROM public.tasks t WHERE t.id=${submission.task_id}::uuid AND t.reward_amount > 0 ON CONFLICT (source_submission_id,entry_type) DO NOTHING`;
      }
      // Referral reward: posted once per invited user, on their first approved submission.
      const referralRewarded = status === "approved"
        ? await postReferralReward(tx as unknown as Parameters<typeof postReferralReward>[0], submission.user_id as string)
        : false;
      await tx`INSERT INTO public.admin_audit_log (actor_user_id, action, entity_type, entity_id, metadata) VALUES (${admin.id}::uuid, ${status === "approved" ? "submission.approved" : "submission.rejected"}, 'task_submission', ${submission.id}::uuid, ${JSON.stringify({ previousStatus: "pending", status, referralRewarded })}::jsonb)`;
      return { kind: "updated" as const, submission };
    });
    if (!result) return NextResponse.json({ error: "Submission not found or already reviewed" }, { status: 409 });
    if (result.kind === "self") return NextResponse.json({ error: "You cannot review your own submission" }, { status: 403 });
    return NextResponse.json({ submission: result.submission, message: "Review saved. Reward ledger entry is simulated only." });
  } catch (error) {
    if (isMissingAuditSchema(error)) {
      return NextResponse.json({ error: "Admin audit schema is not installed in this environment. No review decision was saved." }, { status: 503 });
    }
    throw error;
  }
}


function isMissingAuditSchema(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "42P01";
}
