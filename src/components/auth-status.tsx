"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth/client";

export function AuthStatus() {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  if (isPending) return <span className="text-xs text-slate-500">Checking session…</span>;
  if (!session?.user) return <><Link href="/auth/sign-in" className="text-xs sm:text-sm text-slate-400 hover:text-white">Sign in</Link><Link href="/auth/sign-up" className="text-xs sm:text-sm rounded-lg bg-violet-500 px-3 py-2">Join</Link></>;

  async function signOut() {
    await authClient.signOut();
    router.refresh();
    router.push("/");
  }

  return (
    <div className="flex items-center gap-2">
      {session.user.email?.toLowerCase() === "pranaysharma253@gmail.com" && (
        <Link href="/admin" className="rounded-lg border border-violet-500/40 bg-violet-500/10 px-3 py-2 text-xs font-medium text-violet-200 hover:bg-violet-500/20">
          Admin workspace
        </Link>
      )}
      <span className="hidden max-w-32 truncate text-xs text-slate-300 sm:block">{session.user.name || session.user.email}</span>
      <button onClick={signOut} className="rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 hover:bg-slate-800">Sign out</button>
    </div>
  );
}
