import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-user";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const submissions = await db`SELECT s.id,s.status,s.evidence_url,EXISTS (SELECT 1 FROM public.submission_screenshots ss WHERE ss.submission_id = s.id) AS has_screenshot,s.submitted_at,s.review_note,t.title AS task_title,t.reward_amount::float8 AS demo_reward,p.display_name,u.email AS member_email FROM public.task_submissions s JOIN public.tasks t ON t.id=s.task_id LEFT JOIN public.user_profiles p ON p.user_id=s.user_id LEFT JOIN neon_auth."user" u ON u.id=s.user_id ORDER BY s.submitted_at DESC LIMIT 200`;
  return NextResponse.json({ submissions });
}
