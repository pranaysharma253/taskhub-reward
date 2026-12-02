import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-user";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  const tasks = await db`SELECT id,title,description,category,reward_amount::float8 AS reward_amount,estimated_minutes,status,created_at FROM public.tasks ORDER BY created_at DESC`;
  return NextResponse.json({ tasks });
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body" }, { status: 400 }); }
  const title = typeof body.title === "string" ? body.title.trim() : "";
  const description = typeof body.description === "string" ? body.description.trim() : "";
  const category = typeof body.category === "string" ? body.category.trim() : "General";
  const reward = Number(body.rewardAmount);
  const minutes = Number(body.estimatedMinutes);
  if (title.length < 3 || title.length > 120 || description.length > 2000 || !Number.isFinite(reward) || reward < 0 || reward > 100000 || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) return NextResponse.json({ error: "Please provide valid task details" }, { status: 400 });

  try {
    const task = await db.begin(async tx => {
      const [created] = await tx`INSERT INTO public.tasks (title,description,category,reward_amount,estimated_minutes,status) VALUES (${title},${description},${category || "General"},${reward},${minutes},'draft') RETURNING id,title,status`;
      await tx`INSERT INTO public.admin_audit_log (actor_user_id, action, entity_type, entity_id, metadata) VALUES (${admin.id}::uuid, 'task.created', 'task', ${created.id}::uuid, ${JSON.stringify({ initialStatus: "draft" })}::jsonb)`;
      return created;
    });
    return NextResponse.json({ task }, { status: 201 });
  } catch (error) {
    if (isMissingAuditSchema(error)) return NextResponse.json({ error: "Admin audit schema is not installed in this environment. No task was created." }, { status: 503 });
    throw error;
  }
}

function isMissingAuditSchema(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "42P01";
}
