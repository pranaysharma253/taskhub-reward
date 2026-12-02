import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth/require-user";
import { AdminWorkspaceTabs } from "@/components/admin-workspace-tabs";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await requireAdmin();
  if (!admin) redirect("/");
  return (
    <main className="admin-shell min-h-screen p-5 text-slate-100 md:p-10">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="admin-back-link">← Dashboard</Link>
        <header className="admin-page-header">
          <div className="flex items-center gap-3">
            <ShieldCheck className="text-violet-300" size={28} />
            <div>
              <p className="admin-eyebrow">TaskHub control centre</p>
              <h1>Admin workspace</h1>
              <p>Signed in as {admin.email}</p>
            </div>
          </div>
          <span className="admin-role-pill">Administrator</span>
        </header>
        <div className="admin-notice">
          Manage tasks, member activity, submissions and campaigns in separate work areas. Reward values displayed in this prototype are simulated credits, not withdrawable cash.
        </div>
        <AdminWorkspaceTabs />
      </div>
    </main>
  );
}
