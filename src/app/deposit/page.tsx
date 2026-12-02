import Link from "next/link";
import { AlertTriangle, ArrowLeft, RefreshCw, ShieldCheck } from "lucide-react";

export default function DepositUnavailablePage() {
  return (
    <main className="min-h-screen bg-[#090d16] text-slate-100 flex items-center justify-center p-6">
      <section className="w-full max-w-lg rounded-3xl border border-slate-800 bg-[#0d1320] p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/20 bg-amber-400/10 text-amber-300">
          <AlertTriangle size={30} />
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[.22em] text-amber-300">Payment service unavailable</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">Connection not established</h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          We’re unable to establish a secure payment session right now. Please try again later or contact support if the issue continues.
        </p>
        <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-left">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
            <ShieldCheck size={17} className="text-emerald-400" />
            No payment was initiated
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            You have not been charged and no money has been added to your TaskHub account.
          </p>
        </div>
        <Link href="/" className="mt-7 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-violet-500 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-400">
          <ArrowLeft size={16} /> Back to dashboard
        </Link>
        <p className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-600">
          <RefreshCw size={12} /> Payment services are currently unavailable.
        </p>
      </section>
    </main>
  );
}
