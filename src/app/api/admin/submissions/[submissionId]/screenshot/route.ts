import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAdmin } from "@/lib/auth/require-user";

// Serves a submission's proof screenshot to administrators only.
export async function GET(_request: NextRequest, context: { params: Promise<{ submissionId: string }> }) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: "Admin access required" }, { status: 403 });

  const { submissionId } = await context.params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(submissionId)) {
    return NextResponse.json({ error: "Invalid submission ID" }, { status: 400 });
  }

  const [row] = await db`SELECT content_type, data FROM public.submission_screenshots WHERE submission_id = ${submissionId}::uuid LIMIT 1`;
  if (!row) return NextResponse.json({ error: "Screenshot not found" }, { status: 404 });

  return new NextResponse(new Uint8Array(row.data as Buffer), {
    headers: {
      "Content-Type": String(row.content_type),
      "Content-Disposition": "inline; filename=\"proof-screenshot\"",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; img-src 'self' data:; sandbox",
    },
  });
}
