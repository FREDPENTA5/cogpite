"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { api } from "@/lib/api";
import { INPUT, PRIMARY } from "@/components/dashboard/shared";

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

  return (
    <div className="mx-auto w-full max-w-[1240px] px-3 pt-3 sm:px-5 md:pl-2 md:pt-5">
      <form onSubmit={save} className="relative rounded-panel bg-white p-5 shadow-card">
        <button type="button" onClick={dismiss} aria-label="Dismiss" className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-control bg-fill hover:bg-[#d8d8d2]">
          <X size={18} />
        </button>
        <p className="pr-12 text-title font-semibold tracking-tight">What should we call you?</p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input className={`${INPUT} shrink-0 sm:flex-1 sm:shrink`} value={name} onChange={(e) => setName(e.target.value)} placeholder="Full name" aria-label="Full name" autoComplete="name" maxLength={100} />
          <input className={`${INPUT} shrink-0 sm:flex-1 sm:shrink`} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Company (optional)" aria-label="Company" autoComplete="organization" maxLength={80} />
          <button type="submit" disabled={saving || (!name.trim() && !company.trim())} className={PRIMARY}>
            {saving ? "Saving" : "Save"}
          </button>
        </div>
        {error && <p className="mt-2 text-small font-normal text-urgent">{error}</p>}
      </form>
    </div>
  );
}
