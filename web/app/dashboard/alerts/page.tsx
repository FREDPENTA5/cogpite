"use client";

import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { Bell, BellOff, Plus, Trash2 } from "lucide-react";
import { api, ApiError, type Alert, type BudgetTier, type Complexity } from "@/lib/api";
import { PlanGate } from "@/components/ui/PlanGate";
import { useToast } from "@/components/ui/Toast";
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

function TagInput({ label, values, suggestions, onChange }: {
  label: string;
  values: string[];
  suggestions: string[];
  onChange: (v: string[]) => void;
}) {
  const inputId = useId();
  const listId = useId();
  const [text, setText] = useState("");

  const add = (raw?: string) => {
    const v = (raw ?? text).trim();
    if (v && !values.includes(v)) onChange([...values, v]);
    setText("");
  };

  const quickPicks = suggestions.filter((s) => !values.includes(s)).slice(0, 6);

  return (
    <div>
      <label htmlFor={inputId} className="mb-2 block text-small font-normal">{label}</label>
      {values.length > 0 && (
        <div className="mb-2 flex flex-wrap gap-2">
          {values.map((v) => (
            <button key={v} type="button" className={chip(true)} aria-label={`Remove ${v}`} onClick={() => onChange(values.filter((x) => x !== v))}>{v} ×</button>
          ))}
        </div>
      )}
      <input
        id={inputId}
        list={suggestions.length ? listId : undefined}
        className={INPUT}
        value={text}
        placeholder={suggestions.length ? "Pick a suggestion or type, then press Enter" : "Type, then press Enter"}
        onChange={(e) => setText(e.target.value)}
        onBlur={() => add()}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
      />
      {suggestions.length > 0 && (
        <datalist id={listId}>
          {suggestions.map((s) => <option key={s} value={s} />)}
        </datalist>
      )}
      {quickPicks.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1.5">
          {quickPicks.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => add(s)}
              className="rounded-control bg-fill px-2.5 py-1 text-meta font-medium text-ink hover:bg-[#d8d8d2]"
            >
              + {s}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function AlertForm({ onSubmit, onCancel }: { onSubmit: (d: AlertFormData) => void; onCancel: () => void }) {
  const [form, setForm] = useState<AlertFormData>(EMPTY_FORM);
  const [categorySuggestions, setCategorySuggestions] = useState<string[]>([]);
  const [techSuggestions, setTechSuggestions] = useState<string[]>([]);

  useEffect(() => {
    api.listCategories().then((rows) => setCategorySuggestions(rows.map((r) => r.category))).catch(() => {});
    api.listTechStacks().then((rows) => setTechSuggestions(rows.map((r) => r.tech))).catch(() => {});
  }, []);

  const set = <K extends keyof AlertFormData>(key: K, value: AlertFormData[K]) => setForm((f) => ({ ...f, [key]: value }));

  return (
    <section className={`${PANEL} mt-4 space-y-6`}>
      <h2 className={H2}>New alert</h2>
      <div>
        <label htmlFor="alert-name" className="mb-2 block text-small font-normal">Name</label>
        <input id="alert-name" className={INPUT} value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="Uganda network tenders" />
      </div>
      <div>
        <p className="mb-2 text-small font-normal">Country</p>
        <div className="flex flex-wrap gap-2">
          {["", "Uganda", "Kenya", "Rwanda", "Tanzania"].map((c) => (
            <button key={c} type="button" aria-pressed={form.country === c} className={chip(form.country === c)} onClick={() => set("country", c)}>{c || "Any"}</button>
          ))}
        </div>
      </div>
      <TagInput label="Categories" values={form.categories} suggestions={categorySuggestions} onChange={(v) => set("categories", v)} />
      <TagInput label="Technology" values={form.techStack} suggestions={techSuggestions} onChange={(v) => set("techStack", v)} />
      <div>
        <p className="mb-2 text-small font-normal">Budget</p>
        <div className="flex flex-wrap gap-2">
          {(["SMALL", "MEDIUM", "LARGE", "ENTERPRISE"] as BudgetTier[]).map((t) => {
            const on = form.budgetTier.includes(t);
            return <button key={t} type="button" aria-pressed={on} className={chip(on)} onClick={() => set("budgetTier", on ? form.budgetTier.filter((x) => x !== t) : [...form.budgetTier, t])}>{titleCase(t)}</button>;
          })}
        </div>
      </div>
      <div>
        <p className="mb-2 text-small font-normal">Complexity</p>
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
  const { toast } = useToast();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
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
      toast("Alert created");
    } catch (err) {
      fail(err, "Could not create the alert. Try again.");
    }
  };

  const handleToggle = async (alert: Alert) => {
    setError("");
    const nextActive = !alert.active;
    setAlerts((prev) => prev.map((a) => (a.id === alert.id ? { ...a, active: nextActive } : a)));
    toast(nextActive ? "Alert turned on" : "Alert paused", "info");
    try {
      const updated = await api.toggleAlert(alert.id, nextActive);
      setAlerts((prev) => prev.map((a) => (a.id === alert.id ? updated : a)));
    } catch (err) {
      setAlerts((prev) => prev.map((a) => (a.id === alert.id ? { ...a, active: !nextActive } : a)));
      fail(err, "Could not update the alert. Try again.");
    }
  };

  const handleDelete = async (id: string) => {
    setError("");
    setDeletingId(id);
    try {
      await api.deleteAlert(id);
      setAlerts((prev) => prev.filter((a) => a.id !== id));
      setConfirmDeleteId(null);
      toast("Alert deleted", "info");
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
    <div className={`${NARROW} animate-panel-in`}>
      <header className={`${PANEL} flex flex-wrap items-end justify-between gap-4`}>
        <div>
          <BigCount value={on}>{on === 1 ? "alert is on" : "alerts are on"}</BigCount>
          <p className="mt-3 text-body text-muted">When a new tender matches, it lands in your notifications.</p>
        </div>
        <button type="button" className={PRIMARY} onClick={() => setShowForm(true)}>
          <Plus size={18} strokeWidth={2} aria-hidden /> New alert
        </button>
      </header>

      {alerts.length >= 3 && (
        <div className="mt-4"><PlanGate feature="More than 3 alerts" requiredPlan="ENTERPRISE_HUNTER"><span /></PlanGate></div>
      )}
      {error && <p role="alert" className="mt-3 rounded-control bg-urgent px-4 py-3 font-medium text-white">{error}</p>}
      {showForm && <AlertForm onSubmit={handleCreate} onCancel={() => setShowForm(false)} />}

      {loadFailed ? (
        <p className={`${PANEL} mt-4 text-title font-normal`}>Could not load your alerts. Refresh the page to try again.</p>
      ) : alerts.length === 0 ? (
        !showForm && <p className={`${PANEL} mt-4 text-title font-normal`}>No alerts yet. Create one and stop checking portals by hand.</p>
      ) : (
        <ul className={`${PANEL} mt-4 divide-y divide-[#efefe9]`}>
          {alerts.map((alert) => {
            const confirming = confirmDeleteId === alert.id;
            return (
              <li key={alert.id} className={`flex flex-wrap items-center gap-x-4 gap-y-2 py-3 first:pt-0 last:pb-0 ${deletingId === alert.id ? "opacity-50" : ""}`}>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-control ${alert.active ? "bg-ink text-white" : "bg-fill text-ink"}`} aria-hidden>
                  {alert.active ? <Bell size={18} /> : <BellOff size={18} />}
                </span>
                <div className="min-w-0 flex-1 basis-[calc(100%-68px)] sm:basis-0">
                  <p className="truncate text-body font-medium">{alert.name}</p>
                  <p className="truncate text-small text-muted">{summary(alert.filters)}</p>
                  <Link href={buildMatchUrl(alert.filters)} className="text-small font-normal underline decoration-2 underline-offset-4 hover:text-brand">
                    {alert.recentMatches} {alert.recentMatches === 1 ? "match" : "matches"}
                  </Link>
                </div>
                {confirming ? (
                  <div className="ml-12 flex items-center gap-2 sm:ml-0">
                    <button
                      type="button"
                      disabled={deletingId === alert.id}
                      onClick={() => handleDelete(alert.id)}
                      className="inline-flex h-9 items-center justify-center rounded-control bg-urgent px-3 text-small font-medium text-white disabled:opacity-40"
                    >
                      {deletingId === alert.id ? "Deleting..." : "Delete"}
                    </button>
                    <button type="button" onClick={() => setConfirmDeleteId(null)} className={QUIET}>
                      Cancel
                    </button>
                  </div>
                ) : (
                  <>
                    <button type="button" role="switch" aria-checked={alert.active} aria-label={`${alert.name} alert`} onClick={() => handleToggle(alert)}
                      className={`relative ml-12 inline-flex h-7 w-12 shrink-0 rounded-full sm:ml-0 ${alert.active ? "bg-brand" : "bg-muted"}`}>
                      <span className={`mt-1 inline-block h-5 w-5 rounded-full bg-white transition-transform ${alert.active ? "translate-x-6" : "translate-x-1"}`} />
                    </button>
                    <button type="button" aria-label={`Delete ${alert.name}`} onClick={() => setConfirmDeleteId(alert.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-fill hover:bg-urgent hover:text-white">
                      <Trash2 size={18} />
                    </button>
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
