import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth/require-user";
import { AdminTaskManager } from "@/components/admin-task-manager";
import { AdminSubmissionQueue } from "@/components/admin-submission-queue";
import { CampaignDraftManager } from "@/components/campaign-draft-manager";
import { AdminUserDirectory } from "@/components/admin-user-directory";
import { AdminAuditLog } from "@/components/admin-audit-log";

export const dynamic = "force-dynamic";
export default async function AdminPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/");
  return <main className="min-h-screen bg-[#090d16] text-slate-100 p-5 md:p-10"><div className="max-w-5xl mx-auto"><Link href="/" className="text-sm text-slate-400">← Dashboard</Link><div className="mt-7 flex items-center gap-3"><ShieldCheck className="text-emerald-300"/><div><h1 className="text-3xl font-semibold">Admin task management</h1><p className="text-sm text-slate-500 mt-1">Signed in as {admin.email}</p></div></div><AdminTaskManager/><AdminSubmissionQueue/><AdminUserDirectory/><AdminAuditLog/><CampaignDraftManager/></div></main>;
}
