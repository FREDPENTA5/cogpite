"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { MailCheck } from "lucide-react";
import { api, ApiError, type AuthConfig } from "@/lib/api";
import { AuthShell } from "@/components/auth/AuthShell";
import { linkClass, Notice, SubmitButton, TextField } from "@/components/auth/ui";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [config, setConfig] = useState<AuthConfig | null>(null);

  useEffect(() => {
    api.authConfig().then(setConfig).catch(() => setConfig({ googleEnabled: false, resetEnabled: false }));
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    if (!email.includes("@")) { setFieldError("Enter the email you signed up with."); return; }
    setFieldError("");
    setLoading(true);
    try {
      await api.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const back = (
    <Link href="/login" className={linkClass}>Back to sign in</Link>
  );

  if (sent) {
    return (
      <AuthShell title="Check your email" subtitle={`If an account exists for ${email.trim()}, we sent a link to reset your password. It expires in 1 hour.`} footer={back}>
        <div className="flex items-center gap-3 rounded-lg border border-slate-200 px-4 py-3.5 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-300">
          <MailCheck size={20} strokeWidth={1.75} className="shrink-0 text-[#477a56]" aria-hidden />
          <span>Nothing there after a few minutes? Check spam, or try again.</span>
        </div>
        <button
          type="button"
          onClick={() => setSent(false)}
          className="mt-5 text-sm text-slate-500 underline underline-offset-4 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
        >
          Use a different email
        </button>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Reset your password" subtitle="Enter your email and we will send you a link to choose a new one." footer={back}>
      {config && !config.resetEnabled ? (
        <Notice tone="info">
          Password reset by email is not set up yet. <Link href="/contact" className="whitespace-nowrap font-medium underline underline-offset-4">Contact us</Link> and we will help you get back in.
        </Notice>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-5">
          {error && <Notice>{error}</Notice>}
          <TextField label="Email" name="email" type="email" value={email} onChange={setEmail} error={fieldError} autoComplete="email" inputMode="email" autoFocus required />
          <SubmitButton loading={loading} loadingText="Sending link">Send reset link</SubmitButton>
        </form>
      )}
    </AuthShell>
  );
}
