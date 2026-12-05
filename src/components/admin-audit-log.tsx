"use client";

import { useEffect, useState } from "react";

type AuditEntry = {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  metadata: Record<string, unknown>;
  created_at: string;
  actor_email: string | null;
  actor_name: string | null;
};

const filters = [
  { value: "", label: "All actions" },
  { value: "task.created", label: "Task created" },
  { value: "task.updated", label: "Task updated" },
  { value: "task.status_changed", label: "Task status changed" },
  { value: "submission.approved", label: "Submission approved" },
  { value: "submission.rejected", label: "Submission rejected" },
  { value: "demo_credits.granted", label: "Reward credits granted" }
];

export function AdminAuditLog() {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [action, setAction] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  async function load(selectedAction = action) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/audit-log?limit=100&action=" + encodeURIComponent(selectedAction));
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load audit log");
      setEntries(data.entries ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load audit log");
      setEntries([]);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/audit-log?limit=100")
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load audit log");
        if (!cancelled) setEntries(data.entries ?? []);
      })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : "Unable to load audit log"); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, []);

  return (
    <section className="glass mt-5 rounded-2xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Admin audit log</h2>
          <p className="mt-1 text-xs text-slate-500">Append-only record of administrative task and review actions.</p>
        </div>
        <span className="text-xs text-slate-400">{entries.length} events shown</span>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <select value={action} onChange={event => { setAction(event.target.value); void load(event.target.value); }} className="rounded-xl border border-slate-700 bg-[#0b1220] px-3 py-2 text-sm text-slate-200">
          {filters.map(filter => <option key={filter.value} value={filter.value}>{filter.label}</option>)}
        </select>
        <button type="button" onClick={() => void load()} disabled={loading} className="rounded-xl border border-slate-700 px-3 py-2 text-sm text-slate-300 disabled:opacity-50">Refresh</button>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-sm text-amber-200">{error}</p>}
      {loading && <p className="mt-4 text-sm text-slate-400">Loading audit events…</p>}
      <div className="mt-4 space-y-2">
        {entries.map(entry => (
          <article key={entry.id} className="rounded-xl border border-slate-800 p-3">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="text-sm font-medium text-slate-200">{entry.action.replaceAll(".", " ").replaceAll("_", " ")}</p>
                <p className="mt-1 text-xs text-slate-400">{entry.actor_name || entry.actor_email || "Admin"} · {new Date(entry.created_at).toLocaleString()}</p>
              </div>
              <span className="rounded-lg bg-slate-800 px-2 py-1 text-[11px] text-slate-400">{entry.entity_type}</span>
            </div>
            <p className="mt-2 break-all text-[11px] text-slate-500">Record: {entry.entity_id}</p>
            {Object.keys(entry.metadata ?? {}).length > 0 && <pre className="mt-2 overflow-x-auto rounded-lg bg-black/20 p-2 text-[11px] text-slate-400">{JSON.stringify(entry.metadata, null, 2)}</pre>}
          </article>
        ))}
        {!loading && !error && entries.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No audit events recorded yet.</p>}
      </div>
      <p className="mt-4 text-xs text-slate-500">Audit records cannot be edited or deleted through the application. Only actions instrumented in this release are recorded.</p>
    </section>
  );
}
