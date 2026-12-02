"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Wallet, Clock3, ShieldCheck, RefreshCw } from "lucide-react";

type Transaction = { id:string; entry_type:string; amount:number; note:string; created_at:string };
type Data = { summary:{balance:number;transaction_count:number}; stats:{completed:number;pending:number}; transactions:Transaction[]; mode:string; cashWithdrawalsEnabled:boolean };

export default function WalletPage() {
  const [data,setData]=useState<Data|null>(null);
  const [error,setError]=useState("");
  const [loading,setLoading]=useState(true);
  async function load(){
    setLoading(true); setError("");
    try { const r=await fetch("/api/wallet",{cache:"no-store"}); const j=await r.json(); if(!r.ok) throw new Error(j.error||"Could not load wallet"); setData(j); }
    catch(e){setError(e instanceof Error?e.message:"Could not load wallet");}
    finally{setLoading(false);}
  }
  useEffect(()=>{const controller=new AbortController();fetch("/api/wallet",{cache:"no-store",signal:controller.signal}).then(async r=>{const j=await r.json();if(!r.ok)throw new Error(j.error||"Could not load wallet");return j as Data;}).then(j=>{setData(j);}).catch(e=>{if(!controller.signal.aborted)setError(e instanceof Error?e.message:"Could not load wallet");}).finally(()=>{if(!controller.signal.aborted)setLoading(false);});return()=>controller.abort();},[]);
  return <main className="min-h-screen bg-[#090d16] p-5 md:p-10 text-slate-100"><div className="mx-auto max-w-4xl">
    <Link href="/" className="ui-button ui-button-ghost mb-7 !min-h-10 !px-0"><ArrowLeft size={16}/> Dashboard</Link>
    <div className="flex items-center justify-between"><div><p className="text-xs uppercase tracking-[.18em] text-violet-300">Account</p><h1 className="mt-2 text-3xl font-semibold">Reward wallet</h1><p className="mt-2 text-sm text-slate-500">Your approved task rewards and transaction history.</p></div><button onClick={()=>void load()} className="ui-icon-button" aria-label="Refresh wallet"><RefreshCw size={17}/></button></div>
    <section className="mt-7 rounded-2xl border border-violet-400/20 bg-gradient-to-br from-[#1a1830] to-[#101725] p-6 md:p-8">
      <div className="flex items-center gap-2 text-sm text-slate-400"><Wallet size={17}/> Demo reward credits</div>
      <p className="mt-4 text-4xl font-semibold">{loading?"—":`₹${Number(data?.summary.balance||0).toFixed(2)}`}</p>
      <p className="mt-2 text-xs text-slate-500">Illustrative credits only · Not money · No cash value</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/deposit" className="ui-button ui-button-primary">Add funds</Link>
        <Link href="/deposit" className="ui-button ui-button-secondary">Withdraw</Link>
      </div>
      <div className="mt-6 flex flex-wrap gap-6 border-t border-slate-700/70 pt-5 text-sm"><div><p className="text-slate-500">Approved tasks</p><p className="mt-1 font-semibold">{data?.stats.completed??"—"}</p></div><div><p className="text-slate-500">Pending review</p><p className="mt-1 font-semibold">{data?.stats.pending??"—"}</p></div><div><p className="text-slate-500">Transactions</p><p className="mt-1 font-semibold">{data?.summary.transaction_count??"—"}</p></div></div>
    </section>
    <div className="mt-5 rounded-xl border border-amber-400/20 bg-amber-400/5 p-4 text-sm text-amber-100"><ShieldCheck size={17} className="inline mr-2"/>Demo mode: deposits, paid task unlocks and cash withdrawals are disabled. Approved task rewards appear here as non-cash test credits.</div>
    <section className="mt-8"><div className="flex items-center gap-2"><Clock3 size={18} className="text-slate-400"/><h2 className="text-lg font-semibold">Transaction history</h2></div>
      {error&&<p role="alert" className="mt-4 rounded-xl bg-rose-500/10 p-4 text-sm text-rose-200">{error}</p>}
      {!loading&&!error&&data?.transactions.length===0&&<p className="mt-4 rounded-xl border border-slate-800 p-6 text-sm text-slate-500">No reward transactions yet. Complete a task and wait for admin approval.</p>}
      <div className="mt-4 space-y-3">{data?.transactions.map(t=><article key={t.id} className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/50 p-4"><div><p className="text-sm font-medium">{t.note||"Reward transaction"}</p><p className="mt-1 text-xs text-slate-500">{new Date(t.created_at).toLocaleString()}</p></div><p className="whitespace-nowrap font-semibold text-emerald-300">+₹{Number(t.amount).toFixed(2)}</p></article>)}</div>
    </section>
    <p className="mt-8 text-xs text-slate-600">TaskHub demo wallet · All values are test credits, not withdrawable funds.</p>
  </div></main>;
}
