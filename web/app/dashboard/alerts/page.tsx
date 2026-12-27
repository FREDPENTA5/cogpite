"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bell, BellOff, Plus, Trash2 } from "lucide-react";
import { api, ApiError, type Alert, type BudgetTier, type Complexity } from "@/lib/api";
import { PlanGate } from "@/components/ui/PlanGate";
import { BigCount, H2, INPUT, Loading, NARROW, PANEL, PRIMARY, QUIET, chip } from "@/components/dashboard/shared";

interface AlertFormData {
  name: string;
  budgetTier: BudgetTier[];
  complexity: Complexity | "";
  country: string;
  techStack: string[];
  categories: string[];
}

const EMPTY_FORM: AlertFormData = {
  name: "", budgetTier: [], complexity: "", country: "", techStack: [], categories: [],
};

const titleCase = (v: string) => v.charAt(0) + v.slice(1).toLowerCase();

function summary(filters: Alert["filters"]): string {
  const parts = [
    filters.country,
    filters.categories?.join(", "),
    filters.techStack?.join(", "),
    filters.budgetTier?.map((t) => `${titleCase(t)} budget`).join(", "),
    filters.complexity?.map((c) => `${titleCase(c)} complexity`).join(", "),
  ].filter(Boolean);
  return parts.length ? parts.join(", ") : "Every new tender";
}

function TagInput({ label, values, onChange }: { label: string; values: string[]; onChange: (v: string[]) => void }) {
  const [text, setText] = useState("");
  const add = () => {
    const v = text.trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setText("");
  };
  return (
    <div>
      <label className="mb-2 block text-small font-semibold">{label}</label>
      {values.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {values.map((v) => (
            <button key={v} type="button" className={chip(true)} aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}>{v} ×</button>
          ))}
        </div>
      )}
      <input className={INPUT} value={text} placeholder="Type, then press Enter" aria-label={label}
        onChange={(e) => setText(e.target.value)} onBlur={add}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }} />
    </div>
  );
}

function AlertForm({ onSubmit, onCancel }: { onSubmit: (d: AlertFormData) => void; onCancel: () => void }) {
  const [form, setForm] = useState<AlertFormData>(EMPTY_FORM);
  const set = <K extends keyof AlertFormData>(key: K, value: AlertFormData[K]) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <section className={`${PANEL} mt-4 space-y-6`}>
      <h2 className={H2}>New alert</h2>
      <div>
        <label htmlFor="alert-name" className="mb-2 block text-small font-semibold">Name</label>
        <input id="alert-name" className={INPUT} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Uganda network tenders" />
      </div>
      <div>
        <p className="mb-2 text-small font-semibold">Country</p>
        <div className="flex flex-wrap gap-2">
          {["", "Uganda", "Kenya", "Rwanda", "Tanzania"].map((c) => (
            <button key={c} type="button" aria-pressed={form.country === c} className={chip(form.country === c)} onClick={() => set("country", c)}>{c || "Any"}</button>
          ))}
        </div>
      </div>
      <TagInput label="Categories" values={form.categories} onChange={(v) => set("categories", v)} />
      <TagInput label="Technology" values={form.techStack} onChange={(v) => set("techStack", v)} />
      <div>
        <p className="mb-2 text-small font-semibold">Budget</p>
        <div className="flex flex-wrap gap-2">
          {(["SMALL", "MEDIUM", "LARGE", "ENTERPRISE"] as BudgetTier[]).map((t) => {
            const on = form.budgetTier.includes(t);
            return <button key={t} type="button" aria-pressed={on} className={chip(on)} onClick={() => set("budgetTier", on ? form.budgetTier.filter((x) => x !== t) : [...form.budgetTier, t])}>{titleCase(t)}</button>;
          })}
        </div>
      </div>
      <div>
        <p className="mb-2 text-small font-semibold">Complexity</p>
        <div className="flex flex-wrap gap-2">
          {(["", "LOW", "MEDIUM", "HIGH", "CRITICAL"] as (Complexity | "")[]).map((c) => (
            <button key={c} type="button" aria-pressed={form.complexity === c} className={chip(form.complexity === c)} onClick={() => set("complexity", c)}>{c ? titleCase(c) : "Any"}</button>
          ))}
        </div>
      </div>
      <div className="flex items-center gap-5">
        <button type="button" className={PRIMARY} disabled={!form.name.trim()} onClick={() => onSubmit(form)}>Create alert</button>
        <button type="button" className={QUIET} onClick={onCancel}>Cancel</button>
      </div>
    </section>
  );
}

export default function AlertsPage() {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [loadFailed, setLoadFailed] = useState(false);

  const fail = (err: unknown, fallback: string) =>
    setError(err instanceof ApiError ? err.message : fallback);

  useEffect(() => {
    api.listAlerts()
      .then(setAlerts)
      .catch(() => setLoadFailed(true))
      .finally(() => setLoading(false));
  }, []);

  const handleCreate = async (form: AlertFormData) => {
    setError("");
    const filters: Alert["filters"] = {};
    if (form.budgetTier.length) filters.budgetTier = form.budgetTier;
    if (form.complexity) filters.complexity = [form.complexity as Complexity];
    if (form.country.trim()) filters.country = form.country.trim();
    if (form.techStack.length) filters.techStack = form.techStack;
    if (form.categories.length) filters.categories = form.categories;
    try {
      const created = await api.createAlert({ name: form.name, filters });
      setAlerts((prev) => [created, ...prev]);
      setShowForm(false);
    } catch (err) {
      fail(err, "Could not create the alert. Try again.");
    }
  };

  const handleToggle = async (alert: Alert) => {
    setError("");
    try {
      const updated = await api.toggleAlert(alert.id, !alert.active);
      setAlerts((prev) => prev.map((a) => a.id === alert.id ? updated : a));
    } catch (err) {
      fail(err, "Could not update the alert. Try again.");
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Delete this alert? This cannot be undone.")) return;
    setError("");
    setDeletingId(id);
    try {
      await api.deleteAlert(id);
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      fail(err, "Could not delete the alert. Try again.");
    } finally {
      setDeletingId(null);
    }
  };

  const buildMatchUrl = (filters: Alert["filters"]) => {
    const p = new URLSearchParams();
    filters.budgetTier?.forEach((t) => p.append("budgetTier", t));
    filters.complexity?.forEach((c) => p.append("complexity", c));
    if (filters.country) p.set("country", filters.country);
    filters.techStack?.forEach((t) => p.append("techStack", t));
    filters.categories?.forEach((c) => p.append("categories", c));
    return `/dashboard/all?${p.toString()}`;
  };

  const on = alerts.filter((a) => a.active).length;
  if (loading) return <Loading label="Loading alerts" />;

  return (
    <div className={NARROW}>
      <header className={`${PANEL} flex flex-wrap items-end justify-between gap-4`}>
        <div>
          <BigCount value={on}>{on === 1 ? "alert is on" : "alerts are on"}</BigCount>
          <p className="mt-3 text-body text-muted">When a new tender matches, it lands in your notifications.</p>
        </div>
        <button type="button" className={PRIMARY} onClick={() => setShowForm(true)}>
          <Plus size={18} strokeWidth={2.5} aria-hidden /> New alert
        </button>
      </header>

      {alerts.length >= 3 && (
        <div className="mt-4"><PlanGate feature="More than 3 alerts" requiredPlan="ENTERPRISE_HUNTER"><span /></PlanGate></div>
      )}
      {error && <p role="alert" className="mt-3 rounded-control bg-urgent px-4 py-3 font-semibold text-white">{error}</p>}
      {showForm && <AlertForm onSubmit={handleCreate} onCancel={() => setShowForm(false)} />}

      {loadFailed ? (
        <p className={`${PANEL} mt-4 text-title font-semibold`}>Could not load your alerts. Refresh the page to try again.</p>
      ) : alerts.length === 0 ? (
        !showForm && <p className={`${PANEL} mt-4 text-title font-semibold`}>No alerts yet. Create one and stop checking portals by hand.</p>
      ) : (
        <ul className={`${PANEL} mt-4 space-y-2`}>
          {alerts.map((alert) => (
            <li key={alert.id} className={`flex flex-wrap items-center gap-x-4 gap-y-2 py-2 ${deletingId === alert.id ? "opacity-50" : ""}`}>
              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-control ${alert.active ? "bg-ink text-white" : "bg-fill text-ink"}`} aria-hidden>
                {alert.active ? <Bell size={18} /> : <BellOff size={18} />}
              </span>
              <div className="min-w-0 flex-1 basis-[calc(100%-68px)] sm:basis-0">
                <p className="truncate text-body font-semibold">{alert.name}</p>
                <p className="truncate text-small text-muted">{summary(alert.filters)}</p>
                <Link href={buildMatchUrl(alert.filters)} className="text-small font-semibold underline decoration-2 underline-offset-4">
                  {alert.recentMatches} {alert.recentMatches === 1 ? "match" : "matches"}
                </Link>
              </div>
              <button type="button" role="switch" aria-checked={alert.active} aria-label={`${alert.name} alert`} onClick={() => handleToggle(alert)}
                className={`relative ml-12 inline-flex h-7 w-12 shrink-0 rounded-full sm:ml-0 ${alert.active ? "bg-brand" : "bg-muted"}`}>
                <span className={`mt-1 inline-block h-5 w-5 rounded-full bg-white transition-transform ${alert.active ? "translate-x-6" : "translate-x-1"}`} />
              </button>
              <button type="button" aria-label={`Delete ${alert.name}`} onClick={() => handleDelete(alert.id)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-fill hover:bg-urgent hover:text-white">
                <Trash2 size={18} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
