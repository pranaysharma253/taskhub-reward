import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth/require-user";
import { db } from "@/lib/db";
import { ReferralShare } from "@/components/referral-share";
import { ArrowLeft, Users, Gift, ShieldCheck, Sparkles, ArrowUpRight } from "lucide-react";

export const dynamic = "force-dynamic";
export default async function ReferralsPage() {
  const user = await requireUser();
  if (!user) redirect("/auth/sign-in");
  let [profile] = await db`UPDATE public.user_profiles SET referral_code = upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)) WHERE user_id = ${user.id}::uuid AND referral_code IS NULL RETURNING referral_code`;
  if (!profile) [profile] = await db`SELECT referral_code FROM public.user_profiles WHERE user_id = ${user.id}::uuid LIMIT 1`;
  const code = profile?.referral_code as string | null;
  const [stats] = code ? await db`SELECT COUNT(*)::int AS joined FROM public.user_profiles WHERE referred_by = ${code}` : [{ joined: 0 }];
  const [earned] = await db`SELECT COUNT(*)::int AS rewarded, COALESCE(SUM(amount),0)::float8 AS total FROM public.reward_ledger WHERE user_id = ${user.id}::uuid AND entry_type = 'referral_reward'`;
  const joined = (stats?.joined as number) ?? 0;
  const rewarded = (earned?.rewarded as number) ?? 0;
  const waiting = Math.max(joined - rewarded, 0);
  return <main className="min-h-screen bg-[#090d16] text-slate-100 p-5 md:p-10"><div className="mx-auto max-w-5xl">
    <Link href="/" className="inline-flex items-center gap-2 text-sm text-slate-400 hover:text-violet-300"><ArrowLeft size={16}/> Dashboard</Link>
    <div className="mt-7 mb-7"><p className="text-xs uppercase tracking-[.18em] text-violet-300 mb-2">Grow together</p><h1 className="text-3xl md:text-4xl font-semibold tracking-tight">Invite your people</h1><p className="mt-2 text-sm text-slate-500 max-w-2xl">Share your personal invite link. You earn ₹200 in reward credits for each person who joins through it and gets their first task approved.</p></div>
    <section className="relative overflow-hidden rounded-2xl border border-violet-400/20 bg-gradient-to-br from-[#201b3c] via-[#171b30] to-[#101725] p-6 md:p-8"><div className="absolute -right-16 -top-20 h-64 w-64 rounded-full bg-violet-500/10 blur-3xl"/><div className="relative grid md:grid-cols-[1fr_auto] gap-6 items-center"><div><div className="inline-flex items-center gap-2 text-xs text-violet-200 rounded-full border border-violet-300/20 bg-violet-400/10 px-3 py-1.5"><Sparkles size={13}/>Your personal invite</div><h2 className="text-2xl md:text-3xl font-semibold mt-4">Good things are better shared.</h2><p className="text-sm text-slate-400 mt-2 max-w-lg">Send your link to friends. Your referral code is unique to your TaskHub account.</p><div className="mt-5"><p className="text-[11px] uppercase tracking-[.16em] text-slate-500 mb-2">Your referral code</p><div className="text-2xl font-semibold tracking-[.22em] text-white">{code || "Not available"}</div></div></div><div className="w-20 h-20 rounded-3xl border border-violet-300/15 bg-violet-400/10 text-violet-200 flex items-center justify-center"><Gift size={34}/></div></div><div className="relative mt-7">{code ? <ReferralShare code={code}/> : <p className="text-sm text-amber-300">We could not create your referral code. Please refresh the page.</p>}</div></section>
    <div className="grid sm:grid-cols-2 gap-4 mt-5">
      <section className="glass rounded-2xl p-5"><div className="flex items-center justify-between"><div className="h-10 w-10 rounded-xl bg-violet-500/15 text-violet-300 flex items-center justify-center"><Users size={19}/></div><span className="text-xs text-slate-500">All time</span></div><p className="text-3xl font-semibold mt-5">{stats?.joined ?? 0}</p><p className="text-sm text-slate-400 mt-1">Joined through your link</p><p className="text-xs text-slate-600 mt-3">Counts accounts successfully attributed to your code.</p></section>
      <section className="glass rounded-2xl p-5"><div className="flex items-center justify-between"><div className="h-10 w-10 rounded-xl bg-emerald-500/10 text-emerald-300 flex items-center justify-center"><ShieldCheck size={19}/></div><span className="text-xs text-slate-500">Reward credits</span></div><p className="text-3xl font-semibold mt-5">₹{Number(earned?.total ?? 0).toFixed(2)}</p><p className="text-sm text-slate-400 mt-1">{rewarded} rewarded · {waiting} waiting for a first approved task</p><p className="text-xs text-slate-600 mt-3">₹200 per invited member. Credits are non-cash and appear in your wallet.</p></section>
    </div>
    <section className="mt-5 rounded-2xl border border-slate-800 bg-slate-900/50 p-6"><h2 className="font-semibold">How referrals work</h2><div className="grid md:grid-cols-3 gap-5 mt-5">{[{n:"01",title:"Share your link",desc:"Copy your personal invite link and send it to someone."},{n:"02",title:"They join TaskHub",desc:"They create a new account using your invite link."},{n:"03",title:"Earn ₹200 credits",desc:"When their first task is approved, ₹200 reward credits are added to your wallet once."}].map(x=><div key={x.n}><p className="text-xs text-violet-300 font-semibold tracking-widest">{x.n}</p><h3 className="text-sm font-medium mt-2">{x.title}</h3><p className="text-xs text-slate-500 leading-5 mt-1">{x.desc}</p></div>)}</div><div className="mt-5 pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"><p className="text-xs text-slate-500">Referral rewards are non-cash reward credits, posted once per invited member. Self-referrals do not qualify.</p><Link href="/account" className="text-sm text-violet-300 inline-flex items-center gap-1">Account settings <ArrowUpRight size={14}/></Link></div></section>
  </div></main>;
}
