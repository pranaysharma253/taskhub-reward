import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-user";
import { postReferralReward } from "@/lib/referrals/reward";

export async function POST(request: NextRequest, context: { params: Promise<{ submissionId: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const { submissionId } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionId)) {
    return NextResponse.json({ error: "Invalid submission ID" }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const decision = body.decision;
  const note = typeof body.note === "string" ? body.note.slice(0, 500) : "";
  if (!["approve", "reject"].includes(decision)) {
    return NextResponse.json({ error: "Decision must be approve or reject" }, { status: 400 });
  }

  try {
    const result = await db.begin(async tx => {
      const [submission] = await tx`SELECT s.id,s.user_id,s.status,t.reward_amount
        FROM public.task_submissions s JOIN public.tasks t ON t.id=s.task_id
        WHERE s.id=${submissionId}::uuid FOR UPDATE OF s`;
      if (!submission) throw new Error("NOT_FOUND");
      if (submission.status !== "pending") throw new Error("ALREADY_REVIEWED");

      const nextStatus = decision === "approve" ? "approved" : "rejected";
      await tx`UPDATE public.task_submissions SET status=${nextStatus},reviewed_at=now(),
        reviewed_by=${admin.id}::uuid,review_note=${note} WHERE id=${submissionId}::uuid`;

      if (decision === "approve" && Number(submission.reward_amount) > 0) {
        await tx`INSERT INTO public.reward_ledger (user_id,entry_type,amount,source_submission_id,note)
          VALUES (${submission.user_id}::uuid,'task_reward',${submission.reward_amount},
          ${submissionId}::uuid,'Demo task reward approved; non-cash credit')
          ON CONFLICT (source_submission_id,entry_type) DO NOTHING`;
      }

      const referralRewarded = decision === "approve"
        ? await postReferralReward(tx as unknown as Parameters<typeof postReferralReward>[0], submission.user_id as string)
        : false;
      await tx`INSERT INTO public.admin_audit_log (actor_user_id,action,entity_type,entity_id,metadata)
        VALUES (${admin.id}::uuid,${decision === "approve" ? "submission.approved" : "submission.rejected"},'submission',${submissionId}::uuid,
          ${JSON.stringify({ memberId: submission.user_id, reward: decision === "approve" ? Number(submission.reward_amount) : 0, note })}::jsonb)`;
      return { status: nextStatus, reward: decision === "approve" ? Number(submission.reward_amount) : 0, referralRewarded };
    });

    return NextResponse.json({ success: true, ...result, mode: "demo_credits" });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "NOT_FOUND") return NextResponse.json({ error: "Submission not found" }, { status: 404 });
    if (message === "ALREADY_REVIEWED") return NextResponse.json({ error: "This submission has already been reviewed" }, { status: 409 });
    return NextResponse.json({ error: "Unable to review submission" }, { status: 500 });
  }
}