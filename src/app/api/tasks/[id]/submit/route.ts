import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/require-user";

export async function POST(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json().catch(() => ({}));
  const evidenceUrl = typeof body.evidenceUrl === "string" ? body.evidenceUrl.trim() : "";
  if (evidenceUrl) {
    try { const url = new URL(evidenceUrl); if (url.protocol !== "https:") throw new Error(); }
    catch { return NextResponse.json({ error: "Evidence must be a valid HTTPS URL" }, { status: 400 }); }
  }
  const [task] = await db`SELECT id FROM public.tasks WHERE id = ${id}::uuid AND status = 'active'`;
  if (!task) return NextResponse.json({ error: "Task not found or unavailable" }, { status: 404 });
  try {
    const [submission] = await db`INSERT INTO public.task_submissions (task_id,user_id,evidence_url)
      VALUES (${id}::uuid,${user.id}::uuid,${evidenceUrl || null})
      ON CONFLICT (task_id,user_id) DO UPDATE SET
        evidence_url = CASE WHEN task_submissions.status = 'rejected' THEN EXCLUDED.evidence_url ELSE task_submissions.evidence_url END,
        status = CASE WHEN task_submissions.status = 'rejected' THEN 'pending' ELSE task_submissions.status END,
        submitted_at = CASE WHEN task_submissions.status = 'rejected' THEN now() ELSE task_submissions.submitted_at END
      RETURNING id,status`;
    if (submission.status !== "pending") return NextResponse.json({ error: "You have already submitted this task." }, { status: 409 });
    return NextResponse.json({ submission }, { status: 201 });
  } catch { return NextResponse.json({ error: "Unable to submit task" }, { status: 500 }); }
}
