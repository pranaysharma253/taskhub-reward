"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { withTimeout } from "@/lib/auth/with-timeout";

export default function SignUpPage() {
  const router = useRouter();
  const [name,setName]=useState(""); const [email,setEmail]=useState(""); const [password,setPassword]=useState(""); const [message,setMessage]=useState(""); const [busy,setBusy]=useState(false);
  async function submit(e:React.FormEvent){
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const result = await withTimeout(authClient.signUp.email({name,email,password}));
      if (result.error) { setMessage(result.error.message || "Registration failed."); return; }
      const referralCode = new URLSearchParams(window.location.search).get("ref");
      if (referralCode) localStorage.setItem("taskhub_pending_referral", referralCode);
      const pendingReferral = localStorage.getItem("taskhub_pending_referral");
      if (pendingReferral) {
        try {
          const claim = await fetch("/api/referrals/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: pendingReferral }) });
          if (claim.ok) localStorage.removeItem("taskhub_pending_referral");
        } catch (error) { console.warn("Referral attribution will be retried after sign-in.", error); }
      }
      router.push("/"); router.refresh();
    } catch (err) {
      console.error("sign-up failed", err);
      setMessage(err instanceof Error ? err.message : "Registration failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return <main className="min-h-screen bg-[#090d16] text-slate-100 flex items-center justify-center p-5"><section className="glass w-full max-w-md rounded-3xl p-8"><Link href="/" className="text-sm text-violet-300">← TaskHub</Link><h1 className="text-2xl font-semibold mt-6">Create account</h1><p className="text-sm text-slate-400 mt-2">Register to use TaskHub.</p><form onSubmit={submit} className="space-y-4 mt-6"><label className="block text-sm">Full name<input required value={name} onChange={e=>setName(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 p-3"/></label><label className="block text-sm">Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 p-3"/></label><label className="block text-sm">Password<input type="password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 p-3"/></label><button disabled={busy} className="w-full rounded-xl bg-violet-500 p-3 font-medium disabled:opacity-50">{busy?"Creating…":"Create account"}</button></form>{message&&<p className="mt-4 text-sm text-rose-300">{message}</p>}<p className="mt-6 text-sm text-slate-400">Already registered? <Link href="/auth/sign-in" className="text-violet-300">Sign in</Link></p></section></main>;
}
