import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/require-user";
import { MAX_SCREENSHOT_BYTES, validateScreenshotBytes } from "@/lib/validation/screenshot";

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

  if (!(request.headers.get("content-type") ?? "").toLowerCase().startsWith("multipart/form-data")) {
    return NextResponse.json({ error: "Please upload a screenshot as proof." }, { status: 415 });
  }
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  const file = form.get("screenshot");
  if (!(file instanceof File)) return NextResponse.json({ error: "Please upload a screenshot as proof." }, { status: 400 });
  if (file.size > MAX_SCREENSHOT_BYTES) return NextResponse.json({ error: "Screenshot must be 2 MB or smaller." }, { status: 413 });

  const bytes = new Uint8Array(await file.arrayBuffer());
  const screenshot = validateScreenshotBytes(bytes);
  if (!screenshot.ok) return NextResponse.json({ error: screenshot.error }, { status: 400 });

  const [task] = await db`SELECT id FROM public.tasks WHERE id = ${taskId}::uuid AND status = 'active' LIMIT 1`;
  if (!task) return NextResponse.json({ error: "Task not found or unavailable" }, { status: 404 });

  try {
    // The submission and its screenshot are saved together, or not at all.
    const submission = await db.begin(async tx => {
      const [row] = await tx`INSERT INTO public.task_submissions (task_id, user_id) VALUES (${taskId}::uuid, ${user.id}::uuid) RETURNING id, status, submitted_at`;
      await tx`INSERT INTO public.submission_screenshots (submission_id, content_type, size_bytes, data) VALUES (${row.id}::uuid, ${screenshot.type}, ${screenshot.size}, ${Buffer.from(bytes)})`;
      return row;
    });
    return NextResponse.json({ submission }, { status: 201 });
  } catch (error) {
    if (typeof error === "object" && error && "code" in error && error.code === "23505") {
      return NextResponse.json({ error: "You have already submitted this task" }, { status: 409 });
    }
    throw error;
  }
}
