import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-user";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const params = request.nextUrl.searchParams;
  const parsedLimit = Number(params.get("limit") ?? 50);
  const parsedOffset = Number(params.get("offset") ?? 0);
  const limit = Number.isInteger(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 100) : 50;
  const offset = Number.isInteger(parsedOffset) ? Math.max(parsedOffset, 0) : 0;
  const action = (params.get("action") ?? "").trim();
  const allowedActions = ["task.created", "task.updated", "task.status_changed", "submission.approved", "submission.rejected", "demo_credits.granted"];
  if (action && !allowedActions.includes(action)) return NextResponse.json({ error: "Invalid audit action filter" }, { status: 400 });

  try {
    const entries = await db`
      SELECT a.id, a.action, a.entity_type, a.entity_id, a.metadata, a.created_at,
        a.actor_user_id, u.email AS actor_email, u.name AS actor_name
      FROM public.admin_audit_log a
      LEFT JOIN neon_auth."user" u ON u.id = a.actor_user_id
      WHERE (${action} = '' OR a.action = ${action})
      ORDER BY a.created_at DESC, a.id DESC
      LIMIT ${limit} OFFSET ${offset}
    `;
    return NextResponse.json({ entries, pagination: { limit, offset, hasMore: entries.length === limit } });
  } catch (error) {
    if (isMissingAuditSchema(error)) return NextResponse.json({ error: "Audit log schema is not installed in this environment." }, { status: 503 });
    throw error;
  }
}

function isMissingAuditSchema(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && error.code === "42P01";
}
