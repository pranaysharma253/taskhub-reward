import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-user";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const params = request.nextUrl.searchParams;
  const search = (params.get("q") ?? "").trim().slice(0, 100);
  const parsedLimit = Number(params.get("limit") ?? 50);
  const parsedOffset = Number(params.get("offset") ?? 0);
  const limit = Number.isInteger(parsedLimit) ? Math.min(Math.max(parsedLimit, 1), 100) : 50;
  const offset = Number.isInteger(parsedOffset) ? Math.max(parsedOffset, 0) : 0;
  const pattern = "%" + search + "%";

  const users = await db`
    SELECT
      u.id,
      u.email,
      u.name,
      p.display_name,
      p.role,
      p.created_at AS joined_at,
      COUNT(DISTINCT s.id)::int AS submission_count,
      COUNT(DISTINCT s.id) FILTER (WHERE s.status = 'approved')::int AS approved_count
    FROM neon_auth."user" u
    LEFT JOIN public.user_profiles p ON p.user_id = u.id
    LEFT JOIN public.task_submissions s ON s.user_id = u.id
    WHERE (
      ${search} = ''
      OR u.email ILIKE ${pattern}
      OR u.name ILIKE ${pattern}
      OR p.display_name ILIKE ${pattern}
    )
    GROUP BY u.id, u.email, u.name, p.display_name, p.role, p.created_at
    ORDER BY p.created_at DESC NULLS LAST, u.email ASC
    LIMIT ${limit} OFFSET ${offset}
  `;

  return NextResponse.json({ users, pagination: { limit, offset, hasMore: users.length === limit } });
}
