"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { api } from "@/lib/api";

const KEY = "cogpite:ask-profile";

export function askForProfile() {
  try { localStorage.setItem(KEY, "1"); } catch {}
}

/** Shown once after an email sign up, which only asks for email and password. */
export function WelcomeCard() {
  const [show, setShow] = useState(false);
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    try { setShow(localStorage.getItem(KEY) === "1"); } catch {}
  }, []);

  if (!show) return null;

  const dismiss = () => {
    try { localStorage.removeItem(KEY); } catch {}
    setShow(false);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      if (name.trim()) await api.updateProfile({ name: name.trim() });
      if (company.trim()) await api.updateWorkspace({ name: company.trim() });
      dismiss();
    } catch {
      setError("That did not save. Try again.");
      setSaving(false);
    }
  };

  const input = "h-10 w-full min-w-0 shrink-0 rounded-lg sm:flex-1 sm:shrink border border-slate-300 bg-white px-3 text-base text-slate-900 outline-none focus:border-[#477a56] sm:text-sm dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100";

  return (
    <form onSubmit={save} className="relative m-3 mt-16 shrink-0 md:mt-3 rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-950">
      <button type="button" onClick={dismiss} aria-label="Dismiss" className="absolute right-3 top-3 text-slate-400 hover:text-slate-700">
        <X size={16} />
      </button>
      <p className="pr-8 text-sm font-medium text-slate-900 dark:text-slate-100">What should we call you?</p>
      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" aria-label="Full name" autoComplete="name" maxLength={100} />
        <input className={input} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company (optional)" aria-label="Company" autoComplete="organization" maxLength={80} />
        <button type="submit" disabled={saving || (!name.trim() && !company.trim())} className="h-10 rounded-lg bg-[#111] px-4 text-sm font-medium text-white disabled:opacity-50 dark:bg-white dark:text-black">
          {saving ? "Saving" : "Save"}
        </button>
      </div>
      {error && <p className="mt-2 text-[13px] text-red-600">{error}</p>}
    </form>
  );
}
