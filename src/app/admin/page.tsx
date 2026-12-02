import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck, ClipboardList, Users, History, ClipboardCheck } from "lucide-react";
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
  return (
    <main className="min-h-screen bg-[#090d16] p-5 text-slate-100 md:p-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="text-sm text-slate-400 hover:text-white">← Dashboard</Link>
        <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-emerald-300" size={27} />
            <div><h1 className="text-3xl font-semibold">Admin workspace</h1><p className="mt-1 text-sm text-slate-500">Signed in as {admin.email}</p></div>
          </div>
          <span className="rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300">Administrator</span>
        </div>

        <nav aria-label="Admin sections" className="mt-7 grid grid-cols-2 gap-3 md:grid-cols-4">
          <AdminNav href="#task-management" icon={<ClipboardList size={17} />} label="Manage tasks" />
          <AdminNav href="#submission-review" icon={<ClipboardCheck size={17} />} label="Review submissions" />
          <AdminNav href="#member-directory" icon={<Users size={17} />} label="Member progress" />
          <AdminNav href="#admin-audit-log" icon={<History size={17} />} label="Audit history" />
        </nav>

        <div className="mt-6 rounded-xl border border-violet-500/20 bg-violet-500/5 p-4 text-sm text-slate-300">
          Use this workspace to publish tasks, review submitted evidence and inspect each member’s progress. Reward amounts shown here are simulated demo credits, not cash.
        </div>

        <AdminTaskManager />
        <div id="submission-review" className="scroll-mt-6"><AdminSubmissionQueue /></div>
        <div id="member-directory" className="scroll-mt-6"><AdminUserDirectory /></div>
        <div id="admin-audit-log" className="scroll-mt-6"><AdminAuditLog /></div>
        <CampaignDraftManager />
      </div>
    </main>
  );
}

function AdminNav({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return <Link href={href} className="flex min-h-12 items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-3 text-sm text-slate-300 transition hover:border-violet-500/40 hover:bg-violet-500/10 hover:text-white">{icon}{label}</Link>;
}
