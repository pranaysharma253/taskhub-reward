import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth/require-user";

export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  const user = await requireUser();
  if (!user) return NextResponse.json({ error: "Authentication required" }, { status: 401 });
  let body: { code?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid request body" }, { status: 400 }); }
  const code = typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!/^[A-Z0-9]{8}$/.test(code)) return NextResponse.json({ error: "Invalid referral code" }, { status: 400 });
  const [inviter] = await db`SELECT user_id FROM public.user_profiles WHERE referral_code = ${code} LIMIT 1`;
  if (!inviter) return NextResponse.json({ error: "Referral code not found" }, { status: 404 });
  if (inviter.user_id === user.id) return NextResponse.json({ error: "You cannot use your own referral code" }, { status: 400 });
  const [updated] = await db`UPDATE public.user_profiles SET referred_by = ${code}, updated_at = now() WHERE user_id = ${user.id}::uuid AND referred_by IS NULL RETURNING user_id`;
  if (!updated) return NextResponse.json({ message: "Referral was already applied or your account is already attributed." }, { status: 200 });
  return NextResponse.json({ success: true });
}
