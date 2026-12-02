import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/require-user";

export async function GET() {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  const [summary] = await db`SELECT COALESCE(SUM(amount),0)::float8 AS balance,
    COUNT(*)::int AS transaction_count FROM public.reward_ledger WHERE user_id = ${user.id}::uuid`;
  const transactions = await db`SELECT id,entry_type,amount::float8 AS amount,note,created_at
    FROM public.reward_ledger WHERE user_id = ${user.id}::uuid ORDER BY created_at DESC LIMIT 100`;
  const [stats] = await db`SELECT COUNT(*) FILTER (WHERE status='approved')::int AS completed,
    COUNT(*) FILTER (WHERE status='pending')::int AS pending
    FROM public.task_submissions WHERE user_id = ${user.id}::uuid`;
  const [taskSummary] = await db`SELECT COUNT(*) FILTER (WHERE status='active')::int AS active FROM public.tasks`;
  return NextResponse.json({ summary, stats, transactions, activeTasks: Number(taskSummary?.active ?? 0), currency: "INR", mode: "demo_credits", cashWithdrawalsEnabled: false });
}
