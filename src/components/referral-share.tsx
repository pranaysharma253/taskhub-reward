"use client";
import { useState } from "react";
import { Copy, Check, Share2 } from "lucide-react";

export function ReferralShare({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    const url = `${window.location.origin}/auth/sign-up?ref=${encodeURIComponent(code)}`;
    try { await navigator.clipboard.writeText(url); setCopied(true); window.setTimeout(() => setCopied(false), 2200); }
    catch { setCopied(false); }
  }
  async function share() {
    const url = `${window.location.origin}/auth/sign-up?ref=${encodeURIComponent(code)}`;
    if (navigator.share) { try { await navigator.share({ title: "Join me on TaskHub", text: "Create your TaskHub account with my invite link.", url }); } catch {} }
    else await copy();
  }
  return <div className="flex flex-col sm:flex-row gap-3"><div className="min-w-0 flex-1 rounded-xl border border-slate-700/80 bg-slate-950/50 px-4 py-3 text-sm text-slate-400 truncate">/auth/sign-up?ref={code}</div><button onClick={copy} className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-600 px-4 py-3 text-sm hover:bg-slate-800 transition">{copied ? <Check size={16}/> : <Copy size={16}/>}{copied ? "Copied" : "Copy link"}</button><button onClick={share} className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-500 px-4 py-3 text-sm font-medium hover:bg-violet-400 transition"><Share2 size={16}/>Share</button></div>;
}
