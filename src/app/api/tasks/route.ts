import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/require-user";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const tasks = await db`SELECT id, title, description, category, reward_amount::float8 AS reward_amount, estimated_minutes, status, created_at FROM public.tasks WHERE status = 'active' ORDER BY created_at DESC`;
  return NextResponse.json({ tasks });
}
