"use client";
import { useEffect, useState } from "react";

type Campaign = { id:string; campaign_name:string; advertiser_reference:string; budget_paise:string|number; status:string; created_at:string };
const input="w-full rounded-xl border border-slate-700 bg-[#0b1220] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-violet-500";
export function CampaignDraftManager(){
 const [enabled,setEnabled]=useState(false);const [campaigns,setCampaigns]=useState<Campaign[]>([]);
 const [name,setName]=useState("");const [ref,setRef]=useState("");const [budget,setBudget]=useState("");
 const [error,setError]=useState("");const [message,setMessage]=useState("");const [busy,setBusy]=useState(false);
 async function load(){setError("");try{const r=await fetch("/api/admin/campaigns");const d=await r.json();setEnabled(Boolean(d.enabled));setCampaigns(d.campaigns||[]);if(!r.ok)throw new Error(d.error||d.message||"Loading failed");}catch(e){setError(e instanceof Error?e.message:"Loading failed")}}
 useEffect(() => { let cancelled = false; fetch("/api/admin/campaigns").then(async r => { const d = await r.json(); if (!r.ok) throw new Error(d.error || d.message || "Loading failed"); if (!cancelled) { setEnabled(Boolean(d.enabled)); setCampaigns(d.campaigns || []); } }).catch(e => { if (!cancelled) setError(e instanceof Error ? e.message : "Loading failed"); }); return () => { cancelled = true; }; }, []);
 async function create(e:React.FormEvent){e.preventDefault();setBusy(true);setError("");setMessage("");try{const r=await fetch("/api/admin/campaigns",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({name,advertiserReference:ref,budgetRupees:Number(budget)})});const d=await r.json();if(!r.ok)throw new Error(d.error||d.errors?.join(" ")||"Campaign creation failed");setMessage("Draft campaign created.");setName("");setRef("");setBudget("");await load()}catch(e){setError(e instanceof Error?e.message:"Campaign creation failed")}finally{setBusy(false)}}
 return <section className="mt-8 grid gap-5 lg:grid-cols-2">
  <form onSubmit={create} className="glass rounded-2xl p-5 space-y-4"><h2 className="text-lg font-semibold">Campaign drafts</h2><p className="text-xs text-slate-500">Draft-only advertiser campaigns. No payment collection or campaign activation.</p>
   <label className="block text-sm text-slate-400">Campaign name<input required minLength={3} maxLength={120} value={name} onChange={e=>setName(e.target.value)} className={input+" mt-2"}/></label>
   <label className="block text-sm text-slate-400">Advertiser reference<input required minLength={2} maxLength={100} value={ref} onChange={e=>setRef(e.target.value)} className={input+" mt-2"}/></label>
   <label className="block text-sm text-slate-400">Budget (₹)<input required type="number" min="0.01" max="10000000" step="0.01" value={budget} onChange={e=>setBudget(e.target.value)} className={input+" mt-2"}/></label>
   <button disabled={!enabled||busy} className="w-full rounded-xl bg-violet-500 px-4 py-3 text-sm disabled:opacity-50">{enabled?"Create draft campaign":"Campaign API disabled"}</button>
   {!enabled&&<p className="text-xs text-amber-300">Enable only after draft schema has been reviewed and applied in an isolated environment.</p>}
  </form>
  <div className="glass rounded-2xl p-5"><h2 className="text-lg font-semibold">Campaign records ({campaigns.length})</h2>{error&&<p className="mt-3 text-sm text-rose-300">{error}</p>}{message&&<p className="mt-3 text-sm text-emerald-300">{message}</p>}
   <div className="mt-4 space-y-3">{campaigns.map(c=><article key={c.id} className="rounded-xl border border-slate-800 p-4"><div className="font-medium">{c.campaign_name}</div><p className="text-xs text-slate-400 mt-1">Ref: {c.advertiser_reference} · Budget ₹{(Number(c.budget_paise)/100).toFixed(2)} · {c.status}</p></article>)}{enabled&&campaigns.length===0&&!error&&<p className="text-sm text-slate-500">No campaigns yet.</p>}</div>
  </div>{error&&<p className="text-sm text-rose-300 lg:col-span-2">{error}</p>}
 </section>
}
