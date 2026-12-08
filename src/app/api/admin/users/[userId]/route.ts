import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-user";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ userId: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const { userId } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userId)) {
    return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });
  }

  const [user] = await db`
    SELECT u.id, u.email, u.name, p.display_name, p.role, p.created_at AS joined_at
    FROM neon_auth."user" u
    LEFT JOIN public.user_profiles p ON p.user_id = u.id
    WHERE u.id = ${userId}::uuid
    LIMIT 1
  `;
  if (!user) return NextResponse.json({ error: "User not found" }, { status: 404 });

  const [wallet] = await db`SELECT COALESCE(SUM(amount),0)::float8 AS balance FROM public.reward_ledger WHERE user_id = ${userId}::uuid`;

  const [activity] = await db`
    SELECT
      COUNT(*)::int AS submission_count,
      COUNT(*) FILTER (WHERE status = 'approved')::int AS approved_count,
      COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected_count,
      COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_count
    FROM public.task_submissions
    WHERE user_id = ${userId}::uuid
  `;
  const submissions = await db`
    SELECT s.id, s.status, s.evidence_url, EXISTS (SELECT 1 FROM public.submission_screenshots ss WHERE ss.submission_id = s.id) AS has_screenshot, s.submitted_at, s.reviewed_at, s.review_note,
      t.title AS task_title, t.reward_amount::float8 AS demo_reward
    FROM public.task_submissions s
    JOIN public.tasks t ON t.id = s.task_id
    WHERE s.user_id = ${userId}::uuid
    ORDER BY s.submitted_at DESC
    LIMIT 100
  `;
  const ledger = await db`
    SELECT id, entry_type, amount::float8 AS amount, note, created_at
    FROM public.reward_ledger
    WHERE user_id = ${userId}::uuid
    ORDER BY created_at DESC
    LIMIT 100
  `;

  return NextResponse.json({ user, wallet: { balance: Number(wallet?.balance ?? 0) }, activity, submissions, simulatedLedger: ledger });
}
