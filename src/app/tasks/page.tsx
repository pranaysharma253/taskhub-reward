"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Clock, ClipboardList, Loader2, Send, Lock, Wallet, ShieldCheck } from "lucide-react";

type Task = { id:string; title:string; description:string; category:string; reward_amount:number; estimated_minutes:number };
type Access = { locked:boolean; balance:number; tasks:Task[] };

export default function Tasks() {
  const [tasks,setTasks]=useState<Task[]>([]);
  const [locked,setLocked]=useState(true);
  const [balance,setBalance]=useState(0);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState<string|null>(null);
  const [message,setMessage]=useState("");
  const [evidenceUrls,setEvidenceUrls]=useState<Record<string,string>>({});

  async function loadTasks(signal?:AbortSignal) {
    setLoading(true); setError("");
    try {
      const response=await fetch("/api/tasks",{cache:"no-store",signal});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Unable to load tasks");
      const access=data as Access;
      setLocked(Boolean(access.locked));
      setBalance(Number(access.balance)||0);
      setTasks(access.tasks||[]);
    } catch(cause) {
      if(signal?.aborted) return;
      setError(cause instanceof Error?cause.message:"Unable to load tasks");
    } finally { if(!signal?.aborted) setLoading(false); }
  }

  useEffect(()=>{
    const controller=new AbortController();
    fetch("/api/tasks",{cache:"no-store",signal:controller.signal})
      .then(async response=>{const data=await response.json();if(!response.ok)throw new Error(data.error||"Unable to load tasks");return data as Access;})
      .then(data=>{setLocked(Boolean(data.locked));setBalance(Number(data.balance)||0);setTasks(data.tasks||[]);})
      .catch(cause=>{if(!controller.signal.aborted)setError(cause instanceof Error?cause.message:"Unable to load tasks");})
      .finally(()=>{if(!controller.signal.aborted)setLoading(false);});
    return()=>controller.abort();
  },[]);

  async function submit(taskId:string) {
    if(locked||balance<=0){setMessage("Tasks are locked while your demo-credit balance is zero.");return;}
    const evidenceUrl=(evidenceUrls[taskId]||"").trim();
    if(evidenceUrl){try{const parsed=new URL(evidenceUrl);if(parsed.protocol!=="https:")throw new Error();}catch{setMessage("Evidence link must be a valid HTTPS URL.");return;}}
    setBusy(taskId);setMessage("");
    try {
      const response=await fetch(`/api/tasks/${taskId}/submit`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({evidenceUrl})});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Submission failed");
      setMessage(`Task submitted for review. Submission ID: ${data.submission.id}`);
    } catch(cause){setMessage(cause instanceof Error?cause.message:"Submission failed");}
    finally{setBusy(null);}
  }

  return <main className="min-h-screen bg-[#090d16] p-5 text-slate-100 md:p-10"><div className="mx-auto max-w-5xl">
    <Link href="/" className="ui-button ui-button-ghost mb-7 !min-h-10 !px-0"><ArrowLeft size={16}/>Dashboard</Link>
    <div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-semibold">Task catalogue</h1><p className="mt-2 text-sm text-slate-500">Tasks unlock when your demo-credit balance is above zero.</p></div><button type="button" onClick={()=>void loadTasks()} className="ui-button ui-button-secondary" disabled={loading}>{loading?<Loader2 className="animate-spin" size={16}/>:<ClipboardList size={16}/>}Refresh</button></div>
    <div className="mt-5 rounded-xl border border-slate-800 bg-slate-900/50 p-4 text-sm text-slate-400"><ShieldCheck size={16} className="mr-2 inline text-violet-300"/>TaskHub currently uses simulated credits only. No real deposits, payment processing or cash withdrawals are available.</div>
    {message&&<p role="status" aria-live="polite" className="mt-5 break-all rounded-xl border border-violet-500/20 bg-violet-500/10 p-3 text-sm text-violet-200">{message}</p>}
    {error&&<p role="alert" className="mt-6 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-200">{error} — Please sign in and try again.</p>}
    {loading&&<div className="mt-10 flex items-center gap-2 text-slate-400"><Loader2 className="animate-spin"/>Checking wallet access…</div>}
    {!loading&&!error&&locked&&<section className="mt-8 rounded-2xl border border-violet-400/20 bg-gradient-to-br from-[#17172b] to-[#101725] p-6 md:p-8">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-violet-300/20 bg-violet-400/10 text-violet-200"><Lock size={22}/></div>
      <p className="mt-5 text-xs font-semibold uppercase tracking-[.16em] text-violet-300">Tasks locked</p>
      <h2 className="mt-2 text-2xl font-semibold">Add eligible credits to unlock tasks</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">Your current demo-credit balance is ₹{balance.toFixed(2)}. Task details, evidence submission and task completion are unavailable until the balance is greater than ₹0.</p>
      <div className="mt-6 flex flex-wrap gap-3"><Link href="/wallet" className="ui-button ui-button-primary"><Wallet size={16}/>View wallet</Link><Link href="/" className="ui-button ui-button-secondary">Back to overview</Link></div>
      <p className="mt-4 text-xs text-slate-500">A real-money top-up option is not enabled in this demo. Do not send money to unlock these tasks.</p>
    </section>}
    {!loading&&!error&&!locked&&tasks.length===0&&<p className="mt-8 text-slate-400">No active tasks are available right now.</p>}
    {!loading&&!error&&!locked&&<div className="mt-8 grid gap-4 md:grid-cols-2">{tasks.map(task=><article key={task.id} className="glass rounded-2xl p-5">
      <div className="flex gap-3"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300"><ClipboardList/></div><div className="min-w-0"><h2 className="font-medium">{task.title}</h2><p className="mt-1 text-xs text-slate-500">{task.category} · <Clock size={12} className="inline"/> {task.estimated_minutes} min</p></div></div>
      <p className="mt-4 text-sm text-slate-400">{task.description}</p>
      <label htmlFor={`evidence-${task.id}`} className="mt-5 block text-xs font-medium text-slate-400">Evidence link <span className="font-normal text-slate-600">(optional, HTTPS only)</span></label>
      <input id={`evidence-${task.id}`} type="url" inputMode="url" autoComplete="url" placeholder="https://example.com/your-proof" value={evidenceUrls[task.id]||""} onChange={event=>setEvidenceUrls(current=>({...current,[task.id]:event.target.value}))} className="ui-input mt-2"/>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 pt-4"><div><p className="text-xs text-slate-500">Simulated reward</p><p className="mt-1 font-semibold text-emerald-300">₹{Number(task.reward_amount).toFixed(2)}</p></div><button type="button" disabled={busy===task.id} onClick={()=>void submit(task.id)} className="ui-button ui-button-primary">{busy===task.id?<Loader2 size={14} className="animate-spin"/>:<Send size={14}/>} {busy===task.id?"Submitting…":"Submit task"}</button></div>
    </article>)}</div>}
  </div></main>;
}
