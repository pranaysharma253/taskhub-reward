import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-user";

export const dynamic = "force-dynamic";

const allowedStatuses = ["draft", "active", "paused", "archived"] as const;

export async function PATCH(request: NextRequest, context: { params: Promise<{ taskId: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const { taskId } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(taskId)) {
    return NextResponse.json({ error: "Invalid task ID" }, { status: 400 });
  }

  let body: Record<string, unknown>;
  try { body = await request.json(); } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const hasDetails = ["title", "description", "category", "rewardAmount", "estimatedMinutes"].some(key => Object.prototype.hasOwnProperty.call(body, key));
  const hasStatus = Object.prototype.hasOwnProperty.call(body, "status");
  if (!hasDetails && !hasStatus) return NextResponse.json({ error: "No task changes supplied" }, { status: 400 });

  const status = hasStatus && typeof body.status === "string" && allowedStatuses.includes(body.status as typeof allowedStatuses[number]) ? body.status : undefined;
  if (hasStatus && !status) return NextResponse.json({ error: "Invalid task status" }, { status: 400 });

  if (hasDetails) {
    if (typeof body.title !== "string" || body.title.trim().length < 3 || body.title.trim().length > 120) {
      return NextResponse.json({ error: "Task title must be between 3 and 120 characters" }, { status: 400 });
    }
    if (typeof body.description !== "string" || body.description.length > 2000) {
      return NextResponse.json({ error: "Description must be 2000 characters or fewer" }, { status: 400 });
    }
    if (typeof body.category !== "string" || body.category.trim().length > 80) {
      return NextResponse.json({ error: "Category must be 80 characters or fewer" }, { status: 400 });
    }
    const reward = Number(body.rewardAmount);
    const minutes = Number(body.estimatedMinutes);
    if (!Number.isFinite(reward) || reward < 0 || reward > 100000 || !Number.isInteger(minutes) || minutes < 1 || minutes > 1440) {
      return NextResponse.json({ error: "Please provide a valid demo reward and estimated duration" }, { status: 400 });
    }
  }

  try {
    const task = await db.begin(async tx => {
      const [current] = await tx`SELECT id,title,description,category,reward_amount::float8 AS reward_amount,estimated_minutes,status FROM public.tasks WHERE id = ${taskId}::uuid FOR UPDATE`;
      if (!current) return null;

      const next = {
        title: hasDetails ? (body.title as string).trim() : current.title,
        description: hasDetails ? body.description as string : current.description,
        category: hasDetails ? (body.category as string).trim() || "General" : current.category,
        reward: hasDetails ? Number(body.rewardAmount) : Number(current.reward_amount),
        minutes: hasDetails ? Number(body.estimatedMinutes) : Number(current.estimated_minutes),
        status: status ?? current.status
      };

      const [updated] = await tx`UPDATE public.tasks SET title=${next.title},description=${next.description},category=${next.category},reward_amount=${next.reward},estimated_minutes=${next.minutes},status=${next.status},updated_at=now() WHERE id=${taskId}::uuid RETURNING id,title,description,category,reward_amount::float8 AS reward_amount,estimated_minutes,status`;
      const metadata = {
        before: { title: current.title, description: current.description, category: current.category, rewardAmount: Number(current.reward_amount), estimatedMinutes: current.estimated_minutes, status: current.status },
        after: next
      };
      await tx`INSERT INTO public.admin_audit_log (actor_user_id,action,entity_type,entity_id,metadata) VALUES (${admin.id}::uuid,'task.updated','task',${taskId}::uuid,${JSON.stringify(metadata)}::jsonb)`;
      return updated;
    });

    if (!task) return NextResponse.json({ error: "Task not found" }, { status: 404 });
    return NextResponse.json({ task });
  } catch (error) {
    if (typeof error === "object" && error !== null && "code" in error && error.code === "42P01") {
      return NextResponse.json({ error: "Admin audit schema is missing. No task changes were saved." }, { status: 503 });
    }
    throw error;
  }
}
