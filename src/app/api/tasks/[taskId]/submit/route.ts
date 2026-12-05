import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/require-user";
import { isJsonObject, normalizeHttpsEvidenceUrl } from "@/lib/validation/request";

export async function POST(request: NextRequest, context: { params: Promise<{ taskId: string }> }) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });

  const [wallet] = await db`SELECT COALESCE(SUM(amount),0)::float8 AS balance FROM public.reward_ledger WHERE user_id = ${user.id}::uuid`;
  if (Number(wallet?.balance ?? 0) <= 0) {
    return NextResponse.json({ error: "Tasks are locked while your reward-credit balance is zero." }, { status: 403 });
  }

  const { taskId } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(taskId)) {
    return NextResponse.json({ error: "Invalid task ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  if (!isJsonObject(body)) return NextResponse.json({ error: "Request body must be a JSON object" }, { status: 400 });

  const evidence = normalizeHttpsEvidenceUrl(body.evidenceUrl);
  if (!evidence.ok) return NextResponse.json({ error: evidence.error }, { status: 400 });
  const evidenceUrl = evidence.value ?? "";

  const [task] = await db`SELECT id FROM public.tasks WHERE id = ${taskId}::uuid AND status = 'active' LIMIT 1`;
  if (!task) return NextResponse.json({ error: "Task not found or unavailable" }, { status: 404 });

  try {
    const [submission] = await db`INSERT INTO public.task_submissions (task_id, user_id, evidence_url) VALUES (${taskId}::uuid, ${user.id}::uuid, ${evidenceUrl || null}) RETURNING id, status, submitted_at`;
    return NextResponse.json({ submission }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && error.code === "23505") {
      return NextResponse.json({ error: "You have already submitted this task" }, { status: 409 });
    }
    throw error;
  }
}

