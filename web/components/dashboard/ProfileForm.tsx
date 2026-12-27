"use client";

import { useState } from "react";
import { api, type TodayResponse } from "@/lib/api";
import { PANEL, PRIMARY, QUIET } from "./shared";

export function ProfileForm({ data, onSaved, onCancel }: { data: TodayResponse; onSaved: () => void; onCancel?: () => void }) {
  const [services, setServices] = useState(data.profile.services);
  const [countries, setCountries] = useState(data.profile.countries);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const toggle = (list: string[], set: (v: string[]) => void, id: string) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const chip = (on: boolean) =>
    `rounded-lg px-3.5 py-2 text-sm font-medium ring-1 ring-inset transition ${on ? "bg-slate-900 text-white ring-slate-900" : "bg-white text-slate-700 ring-slate-300 hover:ring-slate-900"}`;

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      await api.setMatchProfile({ services, countries });
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not save. Try again.");
      setSaving(false);
    }
  };

  return (
    <section className={`${PANEL} p-5 sm:p-7`}>
      <h2 className="text-lg font-semibold text-slate-900">What does your company sell?</h2>
      <p className="mt-1 text-sm text-slate-500">We use this to put the tenders you can bid for at the top.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {data.services.map((s) => (
          <button key={s.id} type="button" aria-pressed={services.includes(s.id)} className={chip(services.includes(s.id))} onClick={() => toggle(services, setServices, s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      <h3 className="mt-6 text-sm font-semibold text-slate-900">Where do you bid?</h3>
      <div className="mt-3 flex flex-wrap gap-2">
        {data.countries.map((c) => (
          <button key={c} type="button" aria-pressed={countries.includes(c)} className={chip(countries.includes(c))} onClick={() => toggle(countries, setCountries, c)}>
            {c}
          </button>
        ))}
      </div>
      {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      <div className="mt-6 flex items-center gap-5">
        <button type="button" className={PRIMARY} disabled={saving || !services.length} onClick={save}>
          {saving ? "Saving" : "Show my matches"}
        </button>
        {onCancel && <button type="button" className={QUIET} onClick={onCancel}>Cancel</button>}
      </div>
    </section>
  );
}
