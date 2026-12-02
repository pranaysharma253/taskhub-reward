"use client";
import { useEffect, useState } from "react";
import { Check, Edit3, Plus, RefreshCw, X } from "lucide-react";

type Task = {
  id: string;
  title: string;
  description: string;
  category: string;
  reward_amount: number;
  estimated_minutes: number;
  status: string;
};
const field = "w-full rounded-xl border border-slate-700 bg-[#0b1220] px-3 py-2.5 text-sm text-slate-100 outline-none focus:border-violet-500";

export function AdminTaskManager() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("General");
  const [reward, setReward] = useState("0");
  const [minutes, setMinutes] = useState("5");
  const [editing, setEditing] = useState<Task | null>(null);

  async function load() {
    setError("");
    try {
      const response = await fetch("/api/admin/tasks", { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to load tasks");
      setTasks(data.tasks ?? []);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to load tasks");
    }
  }

  useEffect(() => {
    let cancelled = false;
    fetch("/api/admin/tasks", { cache: "no-store" })
      .then(async response => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Unable to load tasks");
        if (!cancelled) setTasks(data.tasks ?? []);
      })
      .catch(cause => {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Unable to load tasks");
      });
    return () => { cancelled = true; };
  }, []);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          rewardAmount: Number(reward),
          estimatedMinutes: Number(minutes)
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not create task");
      setMessage("Draft task created. Edit it or activate it when ready.");
      setTitle("");
      setDescription("");
      setCategory("General");
      setReward("0");
      setMinutes("5");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not create task");
    } finally {
      setBusy(false);
    }
  }

  function beginEdit(task: Task) {
    setEditing({ ...task });
    setError("");
    setMessage("");
  }

  async function saveEdit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing) return;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/tasks/" + editing.id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: editing.title,
          description: editing.description,
          category: editing.category,
          rewardAmount: Number(editing.reward_amount),
          estimatedMinutes: Number(editing.estimated_minutes)
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Task update failed");
      setEditing(null);
      setMessage("Task details saved.");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Task update failed");
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(task: Task, status: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const response = await fetch("/api/admin/tasks/" + task.id, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Status update failed");
      setMessage("Task status changed to " + status + ".");
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Status update failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div id="task-management" className="mt-8 grid gap-5 lg:grid-cols-[.85fr_1.15fr]">
      <form onSubmit={create} className="glass space-y-4 rounded-2xl p-5">
        <div>
          <p className="text-xs uppercase tracking-wider text-violet-300">Task builder</p>
          <h2 className="mt-1 text-lg font-semibold">Create a task</h2>
          <p className="mt-1 text-xs text-slate-500">New tasks are saved as drafts until you activate them.</p>
        </div>
        <Field label="Task title"><input required minLength={3} maxLength={120} value={title} onChange={event => setTitle(event.target.value)} className={field} /></Field>
        <Field label="Description"><textarea value={description} onChange={event => setDescription(event.target.value)} maxLength={2000} rows={4} className={field} /></Field>
        <Field label="Category"><input value={category} onChange={event => setCategory(event.target.value)} maxLength={80} className={field} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Demo reward (₹)"><input type="number" min="0" max="100000" step="0.01" value={reward} onChange={event => setReward(event.target.value)} className={field} /></Field>
          <Field label="Estimated minutes"><input type="number" min="1" max="1440" value={minutes} onChange={event => setMinutes(event.target.value)} className={field} /></Field>
        </div>
        <button disabled={busy} className="w-full rounded-xl bg-violet-500 px-4 py-3 text-sm font-medium disabled:opacity-50"><Plus size={16} className="mr-2 inline" />Create draft</button>
      </form>

      <section className="glass rounded-2xl p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div><h2 className="text-lg font-semibold">Manage tasks ({tasks.length})</h2><p className="mt-1 text-xs text-slate-500">Edit task details or control member visibility.</p></div>
          <button type="button" onClick={() => void load()} disabled={busy} aria-label="Refresh tasks" className="rounded-lg border border-slate-700 p-2 text-slate-400"><RefreshCw size={16} /></button>
        </div>
        {error && <p role="alert" className="mb-3 rounded-lg bg-rose-500/10 p-3 text-sm text-rose-300">{error}</p>}
        {message && <p role="status" className="mb-3 rounded-lg bg-emerald-500/10 p-3 text-sm text-emerald-300">{message}</p>}

        {editing && (
          <form onSubmit={saveEdit} className="mb-4 space-y-3 rounded-xl border border-violet-500/30 bg-violet-500/5 p-4">
            <div className="flex items-center justify-between"><h3 className="font-semibold">Edit task</h3><button type="button" onClick={() => setEditing(null)} aria-label="Cancel editing" className="text-slate-400"><X size={18} /></button></div>
            <Field label="Title"><input required minLength={3} maxLength={120} value={editing.title} onChange={event => setEditing({ ...editing, title: event.target.value })} className={field} /></Field>
            <Field label="Description"><textarea rows={3} maxLength={2000} value={editing.description} onChange={event => setEditing({ ...editing, description: event.target.value })} className={field} /></Field>
            <Field label="Category"><input maxLength={80} value={editing.category} onChange={event => setEditing({ ...editing, category: event.target.value })} className={field} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Demo reward (₹)"><input type="number" min="0" max="100000" step="0.01" value={editing.reward_amount} onChange={event => setEditing({ ...editing, reward_amount: Number(event.target.value) })} className={field} /></Field>
              <Field label="Minutes"><input type="number" min="1" max="1440" value={editing.estimated_minutes} onChange={event => setEditing({ ...editing, estimated_minutes: Number(event.target.value) })} className={field} /></Field>
            </div>
            <button disabled={busy} className="w-full rounded-xl bg-violet-500 px-4 py-2.5 text-sm font-medium disabled:opacity-50"><Check size={15} className="mr-2 inline" />Save task changes</button>
          </form>
        )}

        <div className="max-h-[720px] space-y-3 overflow-auto">
          {tasks.map(task => (
            <article key={task.id} className="rounded-xl border border-slate-800 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0"><h3 className="font-medium">{task.title}</h3><p className="mt-1 text-xs text-slate-500">{task.category} · ₹{Number(task.reward_amount).toFixed(2)} demo · {task.estimated_minutes} min</p><p className="mt-2 line-clamp-2 text-xs text-slate-400">{task.description}</p></div>
                <span className="rounded-full bg-slate-800 px-2.5 py-1 text-xs capitalize text-slate-300">{task.status}</span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                <button type="button" disabled={busy} onClick={() => beginEdit(task)} className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/40 px-3 py-1.5 text-xs text-violet-200 disabled:opacity-50"><Edit3 size={13} />Edit details</button>
                {(task.status === "active" ? ["paused", "archived"] : task.status === "draft" ? ["active", "archived"] : task.status === "paused" ? ["active", "archived"] : ["draft"]).map(status => <button type="button" key={status} disabled={busy} onClick={() => void changeStatus(task, status)} className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs capitalize hover:bg-slate-800 disabled:opacity-50">{status}</button>)}
              </div>
            </article>
          ))}
          {tasks.length === 0 && !error && <p className="py-6 text-center text-sm text-slate-500">No tasks yet. Create your first draft on the left.</p>}
        </div>
      </section>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block text-sm text-slate-400">{label}<div className="mt-2">{children}</div></label>;
}