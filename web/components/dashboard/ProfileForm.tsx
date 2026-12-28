"use client";

import { useEffect, useId, useState } from "react";
import { api, type BudgetTier, type TodayResponse } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import { H2, INPUT, PRIMARY, QUIET, chip } from "./shared";

const DEFAULT_BUDGETS: BudgetTier[] = ["SMALL", "MEDIUM", "LARGE", "ENTERPRISE"];
const BUDGET_LABELS: Record<BudgetTier, string> = {
  SMALL: "Small (< $25k)",
  MEDIUM: "Medium ($25k–$100k)",
  LARGE: "Large ($100k–$500k)",
  ENTERPRISE: "Enterprise ($500k+)",
};
const DEFAULT_TECH = [
  "Cisco", "Fortinet", "Microsoft", "AWS", "Oracle", "SAP",
  "Linux", "VMware", "Fiber / LAN", "Python", "React", "PostgreSQL",
];

export function ProfileForm({ data, onSaved, onCancel }: { data: TodayResponse; onSaved: () => void; onCancel?: () => void }) {
  const { toast } = useToast();
  const companyId = useId();
  const techId = useId();

  const [company, setCompany] = useState("");
  const [initialCompany, setInitialCompany] = useState("");
  const [services, setServices] = useState(data.profile.services);
  const [countries, setCountries] = useState(data.profile.countries);
  const [budgetTiers, setBudgetTiers] = useState<BudgetTier[]>(data.profile.budgetTiers ?? []);
  const [techStack, setTechStack] = useState<string[]>(data.profile.techStack ?? []);
  const [customTech, setCustomTech] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getWorkspace()
      .then((w) => {
        const clean = w.name.endsWith("'s workspace") ? "" : w.name;
        setCompany(clean);
        setInitialCompany(w.name);
      })
      .catch(() => {});
  }, []);

  const toggle = <T extends string>(list: T[], set: (v: T[]) => void, id: T) =>
    set(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  const addCustomTech = () => {
    const v = customTech.trim();
    if (v && !techStack.some((t) => t.toLowerCase() === v.toLowerCase())) {
      setTechStack([...techStack, v]);
    }
    setCustomTech("");
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const trimmedCompany = company.trim();
      if (trimmedCompany && trimmedCompany !== initialCompany) {
        await api.updateWorkspace({ name: trimmedCompany });
        window.dispatchEvent(new Event("cogpite:workspace-updated"));
      }
      await api.setMatchProfile({ services, countries, budgetTiers, techStack });
      try { localStorage.removeItem("cogpite:ask-profile"); } catch {}
      toast("Company profile saved");
      onSaved();
    } catch (err) {
      setError(err instanceof Error ? err.message : "That did not save. Try again.");
      setSaving(false);
    }
  };

  const budgets = data.budgetTiers?.length ? data.budgetTiers : DEFAULT_BUDGETS;
  const techSuggestions = Array.from(new Set([...(data.techStacks?.length ? data.techStacks : DEFAULT_TECH), ...techStack]));

  return (
    <section className="space-y-6">
      <div>
        <label htmlFor={companyId} className={H2}>Company name</label>
        <p className="mt-1 text-small text-muted">Used for your workspace and team invites.</p>
        <input
          id={companyId}
          className={`${INPUT} mt-2.5 max-w-sm`}
          value={company}
          onChange={(e) => setCompany(e.target.value)}
          placeholder="e.g. Penta Systems Ltd"
          maxLength={80}
        />
      </div>

      <div>
        <h2 className={H2}>What does your company sell?</h2>
        <p className="mt-1 text-small text-muted">Pick all that apply. Matching tenders move to the top.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {data.services.map((s) => (
            <button key={s.id} type="button" aria-pressed={services.includes(s.id)} className={chip(services.includes(s.id))} onClick={() => toggle(services, setServices, s.id)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className={H2}>Where do you bid?</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {data.countries.map((c) => (
            <button key={c} type="button" aria-pressed={countries.includes(c)} className={chip(countries.includes(c))} onClick={() => toggle(countries, setCountries, c)}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div>
        <h3 className={H2}>Target contract size <span className="text-small font-normal text-muted">(optional)</span></h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {budgets.map((b) => (
            <button key={b} type="button" aria-pressed={budgetTiers.includes(b)} className={chip(budgetTiers.includes(b))} onClick={() => toggle(budgetTiers, setBudgetTiers, b)}>
              {BUDGET_LABELS[b]}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor={techId} className={H2}>Tech stack &amp; vendors <span className="text-small font-normal text-muted">(optional)</span></label>
        <p className="mt-1 text-small text-muted">Tenders mentioning these technologies get boosted in your fit score.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {techSuggestions.map((t) => (
            <button key={t} type="button" aria-pressed={techStack.includes(t)} className={chip(techStack.includes(t))} onClick={() => toggle(techStack, setTechStack, t)}>
              {t}
            </button>
          ))}
        </div>
        <div className="mt-3 flex max-w-sm gap-2">
          <input
            id={techId}
            className={INPUT}
            value={customTech}
            onChange={(e) => setCustomTech(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); addCustomTech(); } }}
            placeholder="Add another vendor or stack, press Enter"
            maxLength={40}
          />
          {customTech.trim() && (
            <button type="button" onClick={addCustomTech} className={chip(true)}>Add</button>
          )}
        </div>
      </div>

      {error && <p role="alert" className="text-body font-medium text-urgent">{error}</p>}
      <div className="flex items-center gap-5 pt-1">
        <button type="button" className={PRIMARY} disabled={saving || !services.length} onClick={save}>
          {saving ? "Saving..." : "Show my matches"}
        </button>
        {onCancel && <button type="button" className={QUIET} onClick={onCancel}>Cancel</button>}
      </div>
    </section>
  );
}
