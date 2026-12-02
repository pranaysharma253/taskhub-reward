"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowLeft, Clock, ClipboardList, Loader2, Send } from "lucide-react";

type Task = {
  id: string;
  title: string;
  description: string;
  category: string;
  reward_amount: number;
  estimated_minutes: number;
};

export default function Tasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [evidenceUrls, setEvidenceUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/tasks")
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load tasks");
        setTasks(data.tasks || []);
      })
      .catch((cause: unknown) => {
        setError(cause instanceof Error ? cause.message : "Unable to load tasks");
      })
      .finally(() => setLoading(false));
  }, []);

  async function submit(taskId: string) {
    const evidenceUrl = (evidenceUrls[taskId] || "").trim();
    if (evidenceUrl) {
      try {
        const parsed = new URL(evidenceUrl);
        if (parsed.protocol !== "https:") throw new Error();
      } catch {
        setMessage("Evidence link must be a valid HTTPS URL.");
        return;
      }
    }

    setBusy(taskId);
    setMessage("");
    try {
      const response = await fetch(`/api/tasks/${taskId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ evidenceUrl }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Submission failed");
      setMessage(`Task submitted for review. Submission ID: ${data.submission.id}`);
    } catch (cause) {
      setMessage(cause instanceof Error ? cause.message : "Submission failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <main className="min-h-screen bg-[#090d16] p-5 text-slate-100 md:p-10">
      <div className="mx-auto max-w-5xl">
        <Link href="/" className="mb-7 flex items-center gap-2 text-sm text-slate-400">
          <ArrowLeft size={16} /> Dashboard
        </Link>
        <h1 className="text-3xl font-semibold">Task catalogue</h1>
        <p className="mt-2 text-slate-500">
          Live tasks loaded from the TaskHub Neon database. Rewards are simulated only.
        </p>

        {message && (
          <p role="status" aria-live="polite" className="mt-5 break-all rounded-xl border border-violet-500/20 bg-violet-500/10 p-3 text-sm text-violet-200">
            {message}
          </p>
        )}
        {error && (
          <p role="alert" className="mt-6 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error} — Please sign in and try again.
          </p>
        )}
        {loading && (
          <div className="mt-10 flex items-center gap-2 text-slate-400">
            <Loader2 className="animate-spin" /> Loading tasks…
          </div>
        )}
        {!loading && !error && tasks.length === 0 && (
          <p className="mt-8 text-slate-400">No active tasks are available right now.</p>
        )}

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {tasks.map((task) => (
            <article key={task.id} className="glass rounded-2xl p-5">
              <div className="flex gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-violet-500/15 text-violet-300">
                  <ClipboardList />
                </div>
                <div className="min-w-0">
                  <h2 className="font-medium">{task.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    {task.category} · <Clock size={12} className="inline" /> {task.estimated_minutes} min
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm text-slate-400">{task.description}</p>
              <label htmlFor={`evidence-${task.id}`} className="mt-5 block text-xs font-medium text-slate-400">
                Evidence link <span className="font-normal text-slate-600">(optional, HTTPS only)</span>
              </label>
              <input
                id={`evidence-${task.id}`}
                type="url"
                inputMode="url"
                autoComplete="url"
                placeholder="https://example.com/your-proof"
                value={evidenceUrls[task.id] || ""}
                onChange={(event) =>
                  setEvidenceUrls((current) => ({ ...current, [task.id]: event.target.value }))
                }
                className="mt-2 w-full rounded-xl border border-slate-700 bg-slate-900/70 px-3 py-2.5 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-violet-400"
              />
              <div className="mt-5 flex items-center justify-between gap-3 border-t border-slate-800 pt-4">
                <div>
                  <p className="text-xs text-slate-500">Illustrative reward</p>
                  <p className="mt-1 font-semibold text-emerald-300">
                    ₹{Number(task.reward_amount).toFixed(2)}
                  </p>
                </div>
                <button
                  disabled={busy === task.id}
                  onClick={() => submit(task.id)}
                  className="flex items-center gap-2 rounded-xl bg-violet-500 px-4 py-2 text-sm disabled:opacity-50"
                >
                  {busy === task.id ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  {busy === task.id ? "Submitting…" : "Submit task"}
                </button>
              </div>
            </article>
          ))}
        </div>
      </div>
    </main>
  );
}
