import Link from "next/link";
import { AlertTriangle, ArrowLeft, RefreshCw, ShieldCheck } from "lucide-react";

export default function DepositUnavailablePage() {
  return (
    <main className="min-h-screen bg-[#090d16] text-slate-100 flex items-center justify-center p-6">
      <section className="w-full max-w-lg rounded-3xl border border-slate-800 bg-[#0d1320] p-8 text-center shadow-2xl">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-amber-400/20 bg-amber-400/10 text-amber-300">
          <AlertTriangle size={30} />
        </div>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[.22em] text-amber-300">Demo mode only</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">Real-money deposits are disabled</h1>
        <p className="mt-3 text-sm leading-6 text-slate-400">
          TaskHub is running with simulated credits only. This page does not accept payments or add money to your account.
        </p>
        <div className="mt-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 text-left">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-200">
            <ShieldCheck size={17} className="text-emerald-400" />
            No payment option is enabled
          </div>
          <p className="mt-2 text-xs leading-5 text-slate-500">
            Do not send money to unlock tasks. Demo credits have no cash value.
          </p>
        </div>
        <Link href="/" className="ui-button ui-button-primary mt-7 w-full">
          <ArrowLeft size={16} /> Back to dashboard
        </Link>
        <p className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-600">
          <RefreshCw size={12} /> Real-money payment processing is not enabled.
        </p>
      </section>
    </main>
  );
}
