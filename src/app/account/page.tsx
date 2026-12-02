import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { ShieldCheck, Mail, UserRound, BadgeCheck, ArrowLeft, LockKeyhole } from "lucide-react";

export const dynamic = "force-dynamic";
export default async function AccountPage() {
  const user = await requireUser();
  if (!user) redirect("/auth/sign-in");
  const [profile] = await db`SELECT created_at FROM public.user_profiles WHERE user_id=${user.id}::uuid LIMIT 1`;
  const verified = Boolean(user.emailVerified);
  return <main className="min-h-screen bg-[#090d16] text-slate-100 p-5 md:p-10"><div className="mx-auto max-w-4xl">
    <Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-violet-300"><ArrowLeft size={16}/> Dashboard</Link>
    <div className="mt-7 mb-7"><p className="text-xs uppercase tracking-[.18em] text-violet-300 mb-2">Settings & security</p><h1 className="text-3xl font-semibold">Account</h1><p className="mt-2 text-sm text-slate-500">Your account details and verification status in one place.</p></div>
    <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-[#151d2d] to-[#0e1522] p-6 md:p-7">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"><div className="flex items-center gap-4"><div className="h-14 w-14 rounded-2xl bg-violet-500/15 text-violet-200 flex items-center justify-center"><UserRound size={25}/></div><div><h2 className="text-lg font-semibold">{user.name || "TaskHub member"}</h2><p className="text-sm text-slate-400 mt-1">{user.email}</p></div></div><span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs text-emerald-300 w-fit"><ShieldCheck size={14}/>Signed in</span></div>
    </section>
    <div className="grid md:grid-cols-2 gap-4 mt-5">
      <section className="glass rounded-2xl p-5"><div className="flex items-center gap-2 text-sm font-medium"><Mail size={17} className="text-violet-300"/>Email verification</div><div className="mt-4 flex items-center gap-2">{verified ? <BadgeCheck size={18} className="text-emerald-400"/> : <LockKeyhole size={18} className="text-amber-300"/>}<span className={verified ? "text-emerald-300 text-sm" : "text-amber-300 text-sm"}>{verified ? "Email verified" : "Verification pending"}</span></div><p className="mt-2 text-xs leading-5 text-slate-500">{verified ? "Your email address is verified with the authentication provider." : "Verify your email to strengthen account security and access supported account features."}</p></section>
      <section className="glass rounded-2xl p-5"><div className="flex items-center gap-2 text-sm font-medium"><ShieldCheck size={17} className="text-violet-300"/>Account access</div><p className="mt-4 text-sm capitalize text-slate-200">{user.role} account</p><p className="mt-2 text-xs leading-5 text-slate-500">Your access level is managed by TaskHub. Support or admin permissions are not self-editable.</p></section>
    </div>
    <section className="mt-5 rounded-2xl border border-slate-800 bg-slate-900/60 p-5"><h2 className="font-medium">Account information</h2><dl className="mt-4 grid sm:grid-cols-2 gap-5 text-sm"><div><dt className="text-xs text-slate-500">Display name</dt><dd className="mt-1">{user.name || "Not provided"}</dd></div><div><dt className="text-xs text-slate-500">Email address</dt><dd className="mt-1 break-all">{user.email}</dd></div><div><dt className="text-xs text-slate-500">Account role</dt><dd className="mt-1 capitalize">{user.role}</dd></div><div><dt className="text-xs text-slate-500">Member since</dt><dd className="mt-1">{profile?.created_at ? new Date(profile.created_at).toLocaleDateString() : "—"}</dd></div></dl></section>
    <p className="mt-5 text-xs text-slate-600">Account status reflects your current authenticated session. It does not represent KYC, payment, or payout verification.</p>
  </div></main>;
}
