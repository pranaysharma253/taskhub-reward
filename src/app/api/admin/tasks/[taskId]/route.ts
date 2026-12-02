import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-user";

export async function PATCH(request: NextRequest, context: { params: Promise<{ taskId: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const { taskId } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(taskId)) return NextResponse.json({ error: "Invalid task ID" }, { status: 400 });
  let body: { status?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body" }, { status: 400 }); }
  const allowed = ["draft","active","paused","archived"];
  const status = typeof body.status === "string" && allowed.includes(body.status) ? body.status : null;
  if (!status) return NextResponse.json({ error: "Invalid task status" }, { status: 400 });

  try {
    const task = await db.begin(async tx => {
      const [current] = await tx`SELECT id, title, status FROM public.tasks WHERE id = ${taskId}::uuid FOR UPDATE`;
      if (!current) return null;
      if (current.status === status) return { id: current.id, title: current.title, status: current.status };
      const [updated] = await tx`UPDATE public.tasks SET status = ${status}, updated_at = now() WHERE id = ${taskId}::uuid RETURNING id,title,status`;
      await tx`INSERT INTO public.admin_audit_log (actor_user_id, action, entity_type, entity_id, metadata) VALUES (${admin.id}::uuid, 'task.status_changed', 'task', ${taskId}::uuid, ${JSON.stringify({ from: current.status, to: status })}::jsonb)`;
      return updated;
    });
    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });
    return NextResponse.json({ task });
  } catch (error) {
    if (isMissingAuditSchema(error)) return NextResponse.json({ error: "Admin audit schema is not installed in this environment. No task status was changed." }, { status: 503 });
    throw error;
  }
}

function isMissingAuditSchema(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "42P01";
}
