import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-user";
import { isJsonObject } from "@/lib/validation/request";
import { validateCampaignDraft } from "@/lib/financial/campaign-validation";

export const dynamic = "force-dynamic";

/** Disabled unless a reviewed draft schema has been applied to an isolated environment. */
function enabled() {
  return process.env.CAMPAIGN_DRAFT_API_ENABLED === "true";
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  if (!enabled()) return NextResponse.json({ enabled: false, campaigns: [], message: "Campaign API is disabled." });
  try {
    const campaigns = await db`SELECT id,campaign_name,advertiser_reference,budget_paise,status,created_at FROM public.campaign_budgets ORDER BY created_at DESC`;
    return NextResponse.json({ enabled: true, campaigns });
  } catch {
    return NextResponse.json({ error: "Campaign schema is unavailable. Apply only in an isolated, reviewed environment." }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  if (!enabled()) return NextResponse.json({ error: "Campaign draft API is disabled." }, { status: 503 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
  if (!isJsonObject(body)) return NextResponse.json({ error: "Request body must be a JSON object" }, { status: 400 });

  const validation = validateCampaignDraft({
    name: body.name,
    advertiserReference: body.advertiserReference,
    budgetRupees: body.budgetRupees,
  });
  if (!validation.ok) return NextResponse.json({ errors: validation.errors }, { status: 400 });

  try {
    const budgetPaise = validation.value.budgetPaise.toString();
    const [campaign] = await db`INSERT INTO public.campaign_budgets (campaign_name,advertiser_reference,budget_paise,status) VALUES (${validation.value.name},${validation.value.advertiserReference},${budgetPaise},'draft') RETURNING id,campaign_name,advertiser_reference,budget_paise,status,created_at`;
    return NextResponse.json({ campaign }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Campaign schema is unavailable. No campaign was created." }, { status: 503 });
  }
}

