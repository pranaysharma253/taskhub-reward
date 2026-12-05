import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-user";
import { validateDemoCreditGrant } from "@/lib/demo-credits/validation";

export const dynamic = "force-dynamic";

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: NextRequest, context: { params: Promise<{ userId: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const { userId } = await context.params;
  if (!uuidPattern.test(userId)) return NextResponse.json({ error: "Invalid user ID" }, { status: 400 });

  const body: unknown = await request.json().catch(() => null);
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }

  const payload = body as Record<string, unknown>;
  const requestId = typeof payload.requestId === "string" ? payload.requestId : "";
  if (!uuidPattern.test(requestId)) return NextResponse.json({ error: "A valid request ID is required" }, { status: 400 });

  const validated = validateDemoCreditGrant({ amount: payload.amount, note: payload.note });
  if (!validated.ok) return NextResponse.json({ error: validated.error }, { status: 400 });
  const { amount, note } = validated.value;

  try {
    const result = await db.begin(async tx => {
      const [member] = await tx`SELECT id FROM neon_auth."user" WHERE id = ${userId}::uuid LIMIT 1`;
      if (!member) throw new Error("USER_NOT_FOUND");

      const [grant] = await tx`
        INSERT INTO public.demo_credit_grants (request_id,user_id,admin_user_id,amount,note)
        VALUES (${requestId}::uuid,${userId}::uuid,${admin.id}::uuid,${amount},${note})
        ON CONFLICT (request_id) DO NOTHING
        RETURNING request_id
      `;
      if (!grant) throw new Error("DUPLICATE_REQUEST");

      await tx`INSERT INTO public.reward_ledger (user_id,entry_type,amount,note)
        VALUES (${userId}::uuid,'adjustment',${amount},${"Admin-granted reward credits: " + note})`;
      await tx`INSERT INTO public.admin_audit_log (actor_user_id,action,entity_type,entity_id,metadata)
        VALUES (${admin.id}::uuid,'demo_credits.granted','user',${userId}::uuid,
          ${JSON.stringify({ amount, note, requestId })}::jsonb)`;

      const [balance] = await tx`SELECT COALESCE(SUM(amount),0)::float8 AS balance FROM public.reward_ledger WHERE user_id=${userId}::uuid`;
      return { amount, balance: Number(balance.balance) };
    });
    return NextResponse.json({ success: true, ...result, mode: "demo_credits" }, { status: 201 });
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (message === "USER_NOT_FOUND") return NextResponse.json({ error: "Member not found" }, { status: 404 });
    if (message === "DUPLICATE_REQUEST") return NextResponse.json({ error: "This grant request was already processed" }, { status: 409 });
    if (typeof error === "object" && error !== null && "code" in error && error.code === "42P01") {
      return NextResponse.json({ error: "Reward-credit grant storage is not installed. Contact the site administrator." }, { status: 503 });
    }
    throw error;
  }
}
