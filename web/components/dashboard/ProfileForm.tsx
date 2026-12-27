"use client";

import { useState } from "react";
import { api, type TodayResponse } from "@/lib/api";
import { H2, PRIMARY, QUIET, chip } from "./shared";

export function ProfileForm({ data, onSaved, onCancel }: { data: TodayResponse; onSaved: () => void; onCancel?: () => void }) {
  const [services, setServices] = useState(data.profile.services);
  const [countries, setCountries] = useState(data.profile.countries);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const toggle = (list: string[], set: (v: string[]) => void, id: string) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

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
    <section>
      <h2 className={H2}>What does your company sell?</h2>
      <p className="mt-1 text-[15px] font-medium text-muted">Pick all that apply. Tenders you can bid for go to the top.</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {data.services.map((s) => (
          <button key={s.id} type="button" aria-pressed={services.includes(s.id)} className={chip(services.includes(s.id))} onClick={() => toggle(services, setServices, s.id)}>
            {s.label}
          </button>
        ))}
      </div>
      <h3 className={`${H2} mt-7`}>Where do you bid?</h3>
      <div className="mt-4 flex flex-wrap gap-2">
        {data.countries.map((c) => (
          <button key={c} type="button" aria-pressed={countries.includes(c)} className={chip(countries.includes(c))} onClick={() => toggle(countries, setCountries, c)}>
            {c}
          </button>
        ))}
      </div>
      {error && <p className="mt-4 text-[15px] font-bold text-urgent">{error}</p>}
      <div className="mt-7 flex items-center gap-5">
        <button type="button" className={PRIMARY} disabled={saving || !services.length} onClick={save}>
          {saving ? "Saving" : "Show my matches"}
        </button>
        {onCancel && <button type="button" className={QUIET} onClick={onCancel}>Cancel</button>}
      </div>
    </section>
  );
}
