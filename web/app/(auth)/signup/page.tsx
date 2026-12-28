"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, ApiError, type AuthConfig } from "@/lib/api";
import { clearSession, getToken, safeNext, setLastAuthMethod, setSession } from "@/lib/auth";
import { track } from "@/lib/analytics";
import { askForProfile } from "@/components/WelcomeCard";
import { AuthShell } from "@/components/auth/AuthShell";
import { CogpiteLoader } from "@/components/ui/CogpiteLoader";
import { GoogleButton, linkClass, Notice, OrDivider, PasswordField, SubmitButton, TextField } from "@/components/auth/ui";

type Field = "email" | "password";

function SignupForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));

  // Links from the tender pages and the digest form arrive with ?email=&market=&intent=digest.
  const digestMarket = params.get("intent") === "digest" ? params.get("market") || "East Africa" : null;

  const [form, setForm] = useState({ email: params.get("email") ?? "", password: "" });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState("");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [config, setConfig] = useState<AuthConfig | null>(null);

  useEffect(() => {
    let active = true;
    const existing = getToken();
    if (existing) {
      api
        .getProfile()
        .then(() => {
          if (active) router.replace(next);
        })
        .catch(() => {
          clearSession();
          if (active) setCheckingSession(false);
        });
    } else {
      setCheckingSession(false);
    }
    api.authConfig().then(setConfig).catch(() => setConfig({ googleEnabled: false, resetEnabled: false }));
    return () => { active = false; };
  }, [next, router]);

  if (checkingSession) {
    return <CogpiteLoader fullScreen label="Resuming your workspace" sublabel="Checking your session…" />;
  }

  const set = (field: Field) => (value: string) => setForm((f) => ({ ...f, [field]: value }));

  const validate = () => {
    const found: Partial<Record<Field, string>> = {};
    if (!form.email.trim()) found.email = "Enter your email address.";
    else if (!form.email.includes("@")) found.email = "Enter a valid email address.";
    if (form.password.length < 8) found.password = "Use at least 8 characters.";
    return found;
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const found = validate();
    setErrors(found);
    setFormError("");
    if (Object.keys(found).length) return;

    setLoading(true);
    try {
      const session = await api.signup({
        // A stand-in until they tell us their name on the dashboard.
        name: form.email.trim().split("@")[0].slice(0, 100),
        email: form.email.trim(),
        password: form.password,
      });
      setSession(session.token);
      setLastAuthMethod("email");
      askForProfile();
      track("sign_up", { method: "email" });
      router.replace(next);
    } catch (err) {
      if (err instanceof ApiError && err.field && err.field in form) {
        setErrors({ [err.field as Field]: err.message });
      } else {
        setFormError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      }
      setLoading(false);
    }
  };

  const loginHref = next === "/dashboard" ? "/login" : `/login?next=${encodeURIComponent(next)}`;

  return (
    <AuthShell
      title="Create your free account"
      subtitle="Follow East African ICT tenders. No card needed."
      banner={
        digestMarket ? (
          <Notice tone="info">
            Finish setting up your workspace to activate your <strong>{digestMarket}</strong> ICT tender alerts.
          </Notice>
        ) : undefined
      }
      footer={
        <>
          Already have an account?{" "}
          <Link href={loginHref} className={linkClass}>Sign in</Link>
        </>
      }
    >
      {config?.googleEnabled && (
        <div className="mb-6 auth-fade">
          <GoogleButton href={api.googleUrl(next, "signup")}>Sign up with Google</GoogleButton>
          <OrDivider />
        </div>
      )}

      <form onSubmit={submit} noValidate className="space-y-5">
        {formError && <Notice>{formError}</Notice>}
        <TextField label="Work email" name="email" type="email" value={form.email} onChange={set("email")} error={errors.email} autoComplete="email" inputMode="email" autoFocus required />
        <PasswordField
          label="Password"
          name="password"
          value={form.password}
          onChange={set("password")}
          error={errors.password}
          autoComplete="new-password"
          hint="Use at least 8 characters."
          showStrength
          required
        />
        <SubmitButton loading={loading} loadingText="Creating your workspace">Create account</SubmitButton>
        <p className="text-center text-[13px] leading-relaxed text-slate-500 dark:text-slate-400">
          By continuing, you agree to our{" "}
          <Link href="/terms" target="_blank" className="underline underline-offset-4 hover:text-slate-900 dark:hover:text-slate-100">Terms</Link>{" "}
          and{" "}
          <Link href="/privacy" target="_blank" className="underline underline-offset-4 hover:text-slate-900 dark:hover:text-slate-100">Privacy Policy</Link>.
        </p>
      </form>
    </AuthShell>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={null}>
      <SignupForm />
    </Suspense>
  );
}
