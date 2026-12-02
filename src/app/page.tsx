"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AuthStatus } from "@/components/auth-status";
import { LayoutDashboard, ClipboardList, Wallet, Users, HelpCircle, ArrowUpRight, Clock, CheckCircle2, Lock, Menu, X, ChevronRight, Gift, TrendingUp, UserRound, Sparkles } from "lucide-react";

const tasks = [
  { title: "Explore a partner website", category: "Website visit", reward: "₹35", time: "3 min", tag: "Quick task", color: "#a78bfa" },
  { title: "Complete a feedback survey", category: "Survey", reward: "₹80", time: "8 min", tag: "Popular", color: "#34d399" },
  { title: "Read sponsored content", category: "Content", reward: "₹25", time: "2 min", tag: "Quick task", color: "#60a5fa" },
  { title: "Product preference survey", category: "Survey", reward: "₹120", time: "12 min", tag: "Featured", color: "#fbbf24" },
];

const nav = [
  { label: "Overview", href: "/", icon: LayoutDashboard },
  { label: "Tasks", href: "/tasks", icon: ClipboardList },
  { label: "Wallet", href: "/wallet", icon: Wallet },
  { label: "Referrals", href: "/referrals", icon: Users },
  { label: "Account", href: "/account", icon: UserRound },
];

export default function Home() {
  const [mobile, setMobile] = useState(false);
  const [notice, setNotice] = useState("");
  const [walletBalance, setWalletBalance] = useState(0);
  const [completedTasks, setCompletedTasks] = useState(0);
  const [activeTaskCount, setActiveTaskCount] = useState(0);
  const [recentTransactions, setRecentTransactions] = useState<Array<{id:string;entry_type:string;amount:number;note:string|null;created_at:string}>>([]);
  useEffect(() => {
    let active = true;
    const refreshWallet = async () => {
      try {
        const response = await fetch("/api/wallet", { cache: "no-store" });
        if (!response.ok) return;
        const data = await response.json();
        if (!active) return;
        setWalletBalance(Number(data.summary?.balance) || 0);
        setCompletedTasks(Number(data.stats?.completed) || 0);
        setActiveTaskCount(Number(data.activeTasks) || 0);
        setRecentTransactions(Array.isArray(data.transactions) ? data.transactions.slice(0, 3) : []);
      } catch { /* Keep the last successfully loaded dashboard state. */ }
    };
    void refreshWallet();
    const interval = window.setInterval(refreshWallet, 15000);
    const onFocus = () => { void refreshWallet(); };
    const onVisibility = () => { if (document.visibilityState === "visible") void refreshWallet(); };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => { active = false; window.clearInterval(interval); window.removeEventListener("focus", onFocus); document.removeEventListener("visibilitychange", onVisibility); };
  }, []);
  return (
    <main className="min-h-screen flex bg-[#090d16] text-slate-100">
      <aside className={`fixed z-30 inset-y-0 left-0 w-64 bg-[#0d1320] border-r border-slate-800/80 p-5 flex flex-col transition-transform lg:translate-x-0 ${mobile ? "translate-x-0" : "-translate-x-full"} lg:static lg:flex`}>
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 rounded-xl bg-violet-500 flex items-center justify-center font-bold text-white shadow-lg shadow-violet-950/40">T</div>
          <div><div className="font-semibold text-lg tracking-wide">TaskHub</div><div className="text-xs text-slate-500">Earn. Complete. Grow.</div></div>
          <button className="ml-auto lg:hidden" onClick={() => setMobile(false)} aria-label="Close menu"><X /></button>
        </div>
        <div className="text-[10px] uppercase tracking-[.2em] text-slate-500 mb-3 px-3">Workspace</div>
        <nav className="space-y-1">
          {nav.map(({ label, href, icon: Icon }) => <Link key={label} href={href} onClick={() => setMobile(false)} className={`w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm transition ${label === "Overview" ? "bg-violet-500/15 text-violet-300 border border-violet-500/20" : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-100"}`}><Icon size={18} />{label}{label === "Referrals" && <span className="ml-auto text-[10px] rounded-full px-2 py-1 bg-slate-800 text-slate-400">Invite</span>}</Link>)}
        </nav>
        <div className="mt-auto">
          <div className="rounded-2xl border border-violet-400/15 bg-gradient-to-br from-violet-500/10 to-slate-900/30 p-4 mb-4">
            <div className="flex items-center gap-2 text-sm font-medium"><Sparkles size={16} className="text-violet-300" />Your TaskHub space</div>
            <p className="text-xs leading-5 text-slate-500 mt-2">Find tasks, track submissions and invite people from one place.</p>
            <Link href="/tasks" className="mt-3 inline-flex items-center gap-1 text-xs text-violet-300">Explore tasks <ArrowUpRight size={13}/></Link>
          </div>
          <Link href="/account" className="w-full text-sm flex items-center gap-3 text-slate-500 p-3 hover:text-slate-200"><HelpCircle size={18}/>Account & support</Link>
          <div className="border-t border-slate-800 pt-4 mt-2 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-violet-500/15 text-violet-300 flex items-center justify-center"><UserRound size={17}/></div>
            <div className="min-w-0"><p className="text-sm">Your account</p><p className="text-xs text-slate-500">Manage your profile</p></div>
          </div>
        </div>
      </aside>
      {mobile && <div className="fixed inset-0 bg-black/60 z-20 lg:hidden" onClick={() => setMobile(false)} />}
      <section className="flex-1 min-w-0">
        <header className="h-[72px] border-b border-slate-800/70 flex items-center justify-between px-5 md:px-8 bg-[#090d16]/90">
          <div className="flex items-center gap-3"><button className="lg:hidden" onClick={() => setMobile(true)} aria-label="Open menu"><Menu/></button><span className="text-sm text-slate-400">Workspace</span><ChevronRight size={15} className="text-slate-600"/><span className="text-sm">Overview</span></div>
          <div className="flex items-center gap-3"><AuthStatus/><Link href="/account" title="Account" className="w-9 h-9 rounded-full border border-slate-700 bg-slate-800/70 text-violet-200 flex items-center justify-center"><UserRound size={17}/></Link></div>
        </header>
        <div className="max-w-[1440px] mx-auto px-5 md:px-8 py-8 md:py-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5 mb-8">
            <div><p className="text-xs font-medium uppercase tracking-[.18em] text-violet-300 mb-3">Your workspace</p><h1 className="text-3xl md:text-[2.55rem] font-semibold tracking-tight">Good to see you <span aria-hidden="true">✦</span></h1><p className="text-slate-500 mt-2">Pick up where you left off and keep things moving.</p></div>
            <Link href={walletBalance > 0 ? "/tasks" : "/wallet"} className="ui-button ui-button-primary w-fit">{walletBalance > 0 ? "Explore tasks" : "View wallet"} <ArrowUpRight size={16}/></Link>
          </div>
          {notice && <div className="mb-5 rounded-xl border border-violet-500/20 bg-violet-500/10 p-3 text-sm text-violet-200 flex justify-between">{notice}<button onClick={() => setNotice("")} aria-label="Dismiss"><X size={16}/></button></div>}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-7">
            <Stat label="Reward credits" value={"₹" + walletBalance.toFixed(2)} icon={Wallet} hint="Demo balance · Not cash" />
            <Stat label="Tasks completed" value={String(completedTasks)} icon={CheckCircle2} hint="Your approved tasks" />
            <Stat label="Available tasks" value={walletBalance > 0 ? String(activeTaskCount) : "Locked"} icon={ClipboardList} hint={walletBalance > 0 ? "Active demo task catalogue" : "Credits required to unlock"} />
            <Stat label="People invited" value="—" icon={Gift} hint="View your referral space" />
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 mb-9">
            <div className="xl:col-span-2 rounded-2xl border border-violet-400/15 bg-gradient-to-br from-[#17172b] via-[#121827] to-[#101725] p-6 md:p-8 relative overflow-hidden">
              <div className="absolute -right-12 -top-16 w-64 h-64 rounded-full bg-violet-500/10 blur-3xl"/>
              <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-5">
                <div><p className="text-sm text-slate-400">Your reward credits</p><h2 className="text-4xl md:text-5xl font-semibold mt-3 tracking-tight">₹{walletBalance.toFixed(2)}</h2><p className="text-xs text-slate-500 mt-3">Preview balance · No cash value or withdrawals</p></div>
                <div className="w-14 h-14 rounded-2xl border border-violet-300/15 bg-violet-400/10 text-violet-200 flex items-center justify-center"><Wallet size={25}/></div>
              </div>
              <div className="relative flex flex-wrap gap-3 mt-7"><Link href="/wallet" className="ui-button ui-button-primary">Wallet details <ArrowUpRight size={15}/></Link><Link href="/profile" className="ui-button ui-button-secondary">View activity</Link></div>
            </div>
            <div className="glass rounded-2xl p-6">
              <div className="flex justify-between items-center"><h3 className="font-medium">Recent activity</h3><Clock size={18} className="text-slate-500"/></div>
              {recentTransactions.length > 0 ? <div className="mt-5 space-y-3">{recentTransactions.map(item => <div key={item.id} className="flex items-center justify-between gap-3 border-t border-slate-800 pt-3"><div className="min-w-0"><p className="text-sm text-slate-300 capitalize">{item.entry_type.replaceAll("_", " ")}</p><p className="truncate text-xs text-slate-500 mt-1">{item.note || "Wallet activity"} · {new Date(item.created_at).toLocaleString()}</p></div><span className={"shrink-0 text-sm font-semibold tabular-nums " + (Number(item.amount) >= 0 ? "text-emerald-300" : "text-rose-300")}>{Number(item.amount) >= 0 ? "+" : ""}₹{Number(item.amount).toFixed(2)}</span></div>)}</div> : <div className="flex flex-col items-center text-center py-8"><div className="w-12 h-12 rounded-2xl bg-slate-800/80 flex items-center justify-center mb-3"><TrendingUp className="text-slate-500"/></div><p className="text-sm text-slate-400">Nothing to show yet</p><p className="text-xs text-slate-600 mt-1">Your task activity will appear here.</p></div>}
            </div>
          </div>
          <div className="flex items-end justify-between mb-4"><div><p className="text-xs uppercase tracking-[.16em] text-slate-500 mb-2">Handpicked for you</p><h3 className="text-xl font-semibold">Explore tasks</h3><p className="text-sm text-slate-500 mt-1">A quick look at the task catalogue.</p></div><Link href="/tasks" className="text-sm text-violet-300 hover:text-violet-200">View all <ChevronRight size={15} className="inline"/></Link></div>
          {walletBalance > 0 ? <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{tasks.map((task, i) => <article key={i} className="glass rounded-2xl p-5 hover:border-slate-600/80 transition-colors"><div className="flex items-start justify-between gap-3"><div className="flex gap-3 min-w-0"><div style={{background:task.color+"20",color:task.color}} className="w-11 h-11 shrink-0 rounded-xl flex items-center justify-center"><ClipboardList size={20}/></div><div className="min-w-0"><h4 className="font-medium">{task.title}</h4><p className="text-xs text-slate-500 mt-1">{task.category} · {task.time}</p></div></div><span className="text-[11px] whitespace-nowrap rounded-full bg-slate-800/80 px-2.5 py-1 text-slate-400">{task.tag}</span></div><div className="flex justify-between items-center mt-5 pt-4 border-t border-slate-800"><div><p className="text-xs text-slate-500">Preview reward</p><p className="text-lg font-semibold text-emerald-300 mt-1">{task.reward}</p></div><Link href="/tasks" className="rounded-xl px-4 py-2 text-sm border border-slate-700 hover:bg-slate-800 flex items-center gap-2"><Lock size={14}/>View task</Link></div></article>)}</div> : <div className="glass rounded-2xl p-6"><div className="flex items-center gap-3"><Lock className="text-violet-300"/><div><h4 className="font-semibold">Task catalogue locked</h4><p className="mt-1 text-sm text-slate-500">Task names, details and submissions stay hidden while your demo-credit balance is ₹0.</p></div></div><Link href="/wallet" className="ui-button ui-button-primary mt-5">Open wallet <ArrowUpRight size={15}/></Link></div>}
          <footer className="mt-10 border-t border-slate-800 pt-5 flex flex-col sm:flex-row justify-between gap-2 text-xs text-slate-600"><span>© 2026 TaskHub</span><span>Preview rewards only · No real-money transactions</span></footer>
        </div>
      </section>
    </main>
  );
}
function Stat({label,value,icon:Icon,hint}:{label:string,value:string,icon:any,hint:string}){return <div className="glass rounded-2xl p-5"><div className="flex justify-between items-center"><p className="text-sm text-slate-400">{label}</p><Icon size={18} className="text-slate-500"/></div><h3 className="text-2xl font-semibold mt-3 tracking-tight">{value}</h3><p className="text-xs text-slate-500 mt-2">{hint}</p></div>}
