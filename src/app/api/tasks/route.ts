import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/require-user";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const [wallet] = await db`SELECT COALESCE(SUM(amount),0)::float8 AS balance FROM public.reward_ledger WHERE user_id = ${user.id}::uuid`;
  const balance = Number(wallet?.balance ?? 0);
  if (balance <= 0) {
    return NextResponse.json({ locked: true, balance: 0, tasks: [], mode: "demo_credits" });
  }
  const tasks = await db`SELECT id, title, description, category, reward_amount::float8 AS reward_amount, estimated_minutes, status, created_at FROM public.tasks WHERE status = 'active' ORDER BY created_at DESC`;
  return NextResponse.json({ locked: false, balance, tasks, mode: "demo_credits" });
}
