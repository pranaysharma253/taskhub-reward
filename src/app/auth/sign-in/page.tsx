"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";
import { withTimeout } from "@/lib/auth/with-timeout";

export default function SignInPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault(); setBusy(true); setMessage("");
    try {
      const result = await withTimeout(authClient.signIn.email({ email, password }));
      if (result.error) { setMessage(result.error.message || "Sign-in failed."); return; }
      const pendingReferral = localStorage.getItem("taskhub_pending_referral");
      if (pendingReferral) {
        try {
          const claim = await fetch("/api/referrals/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code: pendingReferral }) });
          if (claim.ok) localStorage.removeItem("taskhub_pending_referral");
        } catch (error) { console.warn("Referral attribution could not be applied yet.", error); }
      }
      router.push("/"); router.refresh();
    } catch (err) {
      console.error("sign-in failed", err);
      setMessage(err instanceof Error ? err.message : "Sign-in failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="min-h-screen bg-[#090d16] text-slate-100 flex items-center justify-center p-5"><section className="glass w-full max-w-md rounded-3xl p-8"><Link href="/" className="text-sm text-violet-300">← TaskHub</Link><h1 className="text-2xl font-semibold mt-6">Sign in</h1><p className="text-sm text-slate-400 mt-2">Sign in to your TaskHub account.</p><form onSubmit={submit} className="space-y-4 mt-6"><label className="block text-sm">Email<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 p-3"/></label><label className="block text-sm">Password<input type="password" required value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900 p-3"/></label><button disabled={busy} className="w-full rounded-xl bg-violet-500 p-3 font-medium disabled:opacity-50">{busy?"Signing in…":"Sign in"}</button></form>{message&&<p className="mt-4 text-sm text-rose-300">{message}</p>}<p className="mt-6 text-sm text-slate-400">New here? <Link href="/auth/sign-up" className="text-violet-300">Create an account</Link></p></section></main>;
}
