"use client";

import { useEffect, useState } from "react";
import { ScreenshotThumb } from "@/components/screenshot-thumb";

type AdminUser = {
  id: string;
  email: string;
  name: string | null;
  display_name: string | null;
  role: string;
  joined_at: string | null;
  submission_count: number;
  approved_count: number;
};
type AdminTask = { id: string; title: string; reward_amount: number; status: string };
type UserDetails = {
  user: AdminUser;
  wallet: { balance: number };
  activity: { submission_count: number; approved_count: number; rejected_count: number; pending_count: number };
  submissions: Array<{ id: string; status: string; evidence_url: string | null; has_screenshot: boolean; submitted_at: string; reviewed_at: string | null; review_note: string | null; task_title: string; demo_reward: number }>;
  simulatedLedger: Array<{ id: string; entry_type: string; amount: number; note: string; created_at: string }>;
};

const panel = "rounded-2xl border border-slate-800 bg-[#0d1422] p-4";
const muted = "text-xs text-slate-500";

export function AdminUserDirectory() {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [selected, setSelected] = useState<UserDetails | null>(null);
  const [loading, setLoading] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");
  const [grantAmount, setGrantAmount] = useState("50");
  const [grantNote, setGrantNote] = useState("QA testing credits");
  const [grantBusy, setGrantBusy] = useState(false);
  const [grantMessage, setGrantMessage] = useState("");
  const [tasks, setTasks] = useState<AdminTask[]>([]);
  const [subTaskId, setSubTaskId] = useState("");
  const [subStatus, setSubStatus] = useState("approved");
  const [subReason, setSubReason] = useState("");
  const [subBusy, setSubBusy] = useState(false);
  const [subMessage, setSubMessage] = useState("");

  async function loadUsers(search = query) {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/users?q=" + encodeURIComponent(search) + "&limit=100");
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load members");
      setUsers(data.users ?? []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load members");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/users?limit=100")
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load members");
        if (!cancelled) setUsers(data.users ?? []);
      })
      .catch(err => { if (!cancelled) setError(err instanceof Error ? err.message : "Unable to load members"); });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/tasks")
      .then(async response => {
        const data = await response.json();
        if (response.ok && !cancelled) setTasks(data.tasks ?? []);
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  async function addSubmission() {
    if (!selected) return;
    const taskId = subTaskId || tasks[0]?.id || "";
    setSubBusy(true);
    setSubMessage("");
    try {
      const response = await fetch("/api/admin/users/" + encodeURIComponent(selected.user.id) + "/submissions", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ taskId, status: subStatus, reason: subReason })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to add submission");
      setSubMessage("Added a " + data.submission.status + " submission." + (data.reward > 0 ? " ₹" + Number(data.reward).toFixed(2) + " reward credits added." : ""));
      setSubReason("");
      await openUser(selected.user.id);
    } catch (err) {
      setSubMessage(err instanceof Error ? err.message : "Unable to add submission");
    } finally { setSubBusy(false); }
  }

  async function grantDemoCredits() {
    if (!selected) return;
    setGrantBusy(true);
    setGrantMessage("");
    try {
      const response = await fetch("/api/admin/users/" + encodeURIComponent(selected.user.id) + "/demo-credits", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestId: crypto.randomUUID(), amount: grantAmount, note: grantNote })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to grant reward credits");
      setGrantMessage("Granted ₹" + Number(data.amount).toFixed(2) + " reward credits. New balance: ₹" + Number(data.balance).toFixed(2) + ".");
      await openUser(selected.user.id);
    } catch (err) {
      setGrantMessage(err instanceof Error ? err.message : "Unable to grant reward credits");
    } finally { setGrantBusy(false); }
  }

  async function openUser(userId: string) {
    setSelected(null);
    setDetailLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/users/" + encodeURIComponent(userId));
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load member activity");
      setSelected(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load member activity");
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <section className="glass rounded-2xl p-5 mt-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Member directory</h2>
          <p className={muted + " mt-1"}>Member activity overview and admin actions.</p>
        </div>
        <span className="text-xs text-slate-400">{users.length} members shown</span>
      </div>

      <form onSubmit={event => { event.preventDefault(); void loadUsers(); }} className="mt-4 flex gap-2">
        <input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search name or email" maxLength={100} className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-[#0b1220] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-violet-500" />
        <button disabled={loading} className="rounded-xl border border-slate-700 px-4 py-2 text-sm text-slate-200 disabled:opacity-50">{loading ? "Searching…" : "Search"}</button>
        <button type="button" onClick={() => { setQuery(""); void loadUsers(""); }} className="rounded-xl border border-slate-700 px-3 py-2 text-sm text-slate-400">Reset</button>
      </form>

      {error && <p role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}

      <div className="mt-4 grid gap-3">
        {users.map(user => (
          <article key={user.id} className={panel}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="truncate text-sm font-medium text-slate-100">{user.display_name || user.name || "Unnamed member"}</h3>
                <p className="truncate text-xs text-slate-400 mt-1">{user.email}</p>
                <p className={muted + " mt-1"}>Joined {user.joined_at ? new Date(user.joined_at).toLocaleDateString() : "—"} · {user.role || "user"} role</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-sm font-medium text-slate-200">{user.submission_count}</p>
                  <p className={muted}>submissions</p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-emerald-300">{user.approved_count}</p>
                  <p className={muted}>approved</p>
                </div>
                <button type="button" onClick={() => void openUser(user.id)} className="rounded-lg border border-violet-500/40 px-3 py-2 text-xs text-violet-200 hover:bg-violet-500/10">Activity</button>
              </div>
            </div>
          </article>
        ))}
        {!loading && users.length === 0 && <p className="py-6 text-center text-sm text-slate-500">No members found.</p>}
      </div>

      {detailLoading && <p className="mt-5 text-sm text-violet-200">Loading member activity…</p>}
      {selected && (
        <div className="mt-6 border-t border-slate-800 pt-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="text-base font-semibold">{selected.user.display_name || selected.user.name || selected.user.email}</h3>
              <p className={muted + " mt-1"}>{selected.user.email}</p>
            </div>
            <button type="button" onClick={() => setSelected(null)} className="text-xs text-slate-400 hover:text-white">Close details</button>
          </div>
          <div className="mt-4 rounded-2xl border border-violet-500/20 bg-violet-500/5 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><div><p className={muted}>Current simulated-credit balance</p><p className="mt-1 text-2xl font-semibold tabular-nums">₹{Number(selected.wallet.balance).toFixed(2)}</p></div><span className="text-xs text-slate-500">Not cash · Not withdrawable</span></div>
            <form onSubmit={event => { event.preventDefault(); void grantDemoCredits(); }} className="mt-4 grid gap-3 sm:grid-cols-[140px_1fr_auto]">
              <label className="text-xs text-slate-400">Amount (₹)<input required type="number" min="0.01" max="5000" step="0.01" value={grantAmount} onChange={event => setGrantAmount(event.target.value)} className="ui-input mt-1"/></label>
              <label className="text-xs text-slate-400">Reason<input required minLength={3} maxLength={160} value={grantNote} onChange={event => setGrantNote(event.target.value)} className="ui-input mt-1"/></label>
              <button type="submit" disabled={grantBusy} className="ui-button ui-button-primary self-end">{grantBusy ? "Granting…" : "Grant reward credits"}</button>
            </form>
            {grantMessage && <p role="status" aria-live="polite" className="mt-3 text-xs text-violet-200">{grantMessage}</p>}
          </div>
          <div className="mt-4 rounded-2xl border border-slate-700 bg-slate-900/40 p-4">
            <p className="text-sm font-medium text-slate-100">Add submission for this member</p>
            <p className={muted + " mt-1"}>Creates a submission record labelled “Added by admin” with your reason, and logs it in the audit log. Approved adds the task’s reward credits once.</p>
            <form onSubmit={event => { event.preventDefault(); void addSubmission(); }} className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-xs text-slate-400 sm:col-span-2">Task<select required value={subTaskId || tasks[0]?.id || ""} onChange={event => setSubTaskId(event.target.value)} className="ui-input mt-1">{tasks.map(task => <option key={task.id} value={task.id}>{task.title} · ₹{Number(task.reward_amount).toFixed(2)}</option>)}</select></label>
              <label className="text-xs text-slate-400">Status<select value={subStatus} onChange={event => setSubStatus(event.target.value)} className="ui-input mt-1"><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label>
              <label className="text-xs text-slate-400">Reason<input required minLength={3} maxLength={160} value={subReason} onChange={event => setSubReason(event.target.value)} placeholder="Why you are adding this" className="ui-input mt-1"/></label>
              <button type="submit" disabled={subBusy || tasks.length === 0} className="ui-button ui-button-primary sm:col-span-2">{subBusy ? "Adding…" : "Add submission"}</button>
            </form>
            {subMessage && <p role="status" aria-live="polite" className="mt-3 text-xs text-violet-200">{subMessage}</p>}
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
            {[
              ["All submissions", selected.activity.submission_count],
              ["Pending", selected.activity.pending_count],
              ["Approved", selected.activity.approved_count],
              ["Rejected", selected.activity.rejected_count]
            ].map(([label, value]) => <div key={String(label)} className={panel}><p className="text-xl font-semibold">{value}</p><p className={muted}>{label}</p></div>)}
          </div>

          <h4 className="mt-5 text-sm font-semibold">Submission history</h4>
          <div className="mt-2 space-y-2">
            {selected.submissions.map(item => (
              <article key={item.id} className="rounded-xl border border-slate-800 p-3">
                <div className="flex flex-wrap justify-between gap-2"><p className="text-sm text-slate-200">{item.task_title}</p><span className="text-xs capitalize text-slate-400">{item.status}</span></div>
                <p className={muted + " mt-1"}>Submitted {new Date(item.submitted_at).toLocaleString()} · Reward ₹{Number(item.demo_reward).toFixed(2)}</p>
                {item.review_note && <p className="mt-2 text-xs text-slate-400">Review note: {item.review_note}</p>}
                {item.has_screenshot ? <ScreenshotThumb submissionId={item.id} /> : item.evidence_url && <a href={item.evidence_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs text-violet-300 underline">Open evidence</a>}
              </article>
            ))}
            {selected.submissions.length === 0 && <p className={muted}>No submissions recorded.</p>}
          </div>

          <h4 className="mt-5 text-sm font-semibold">Simulated reward ledger</h4>
          <div className="mt-2 space-y-2">
            {selected.simulatedLedger.map(entry => (
              <div key={entry.id} className="flex flex-wrap justify-between gap-2 rounded-xl border border-slate-800 p-3">
                <div><p className="text-xs capitalize text-slate-300">{entry.entry_type.replaceAll("_", " ")}</p><p className={muted}>{entry.note || "—"} · {new Date(entry.created_at).toLocaleString()}</p></div>
                <p className="text-sm tabular-nums text-slate-200">₹{Number(entry.amount).toFixed(2)}</p>
              </div>
            ))}
            {selected.simulatedLedger.length === 0 && <p className={muted}>No simulated ledger entries.</p>}
          </div>
          <p className="mt-3 text-xs text-amber-300/80">Ledger amounts are prototype simulation records, not withdrawable cash.</p>
        </div>
      )}
    </section>
  );
}
