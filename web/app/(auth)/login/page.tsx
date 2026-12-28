"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, ApiError, type AuthConfig } from "@/lib/api";
import { clearSession, getLastAuthMethod, getToken, safeNext, setLastAuthMethod, setSession, type AuthMethod } from "@/lib/auth";
import { track } from "@/lib/analytics";
import { AuthShell } from "@/components/auth/AuthShell";
import { CogpiteLoader } from "@/components/ui/CogpiteLoader";
import { GoogleButton, linkClass, Notice, OrDivider, PasswordField, SubmitButton, TextField } from "@/components/auth/ui";

const URL_ERRORS: Record<string, string> = {
  google_unavailable: "Google sign in is not available right now. Use your email and password.",
  google_cancelled: "Google sign in was cancelled.",
  google_failed: "We could not sign you in with Google. Try again or use your email and password.",
  google_no_account: "No Cogpite account exists for that Google email yet. Create an account to get started.",
  google_account_exists: "An account with that email already exists. Sign in below.",
};

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const errorCode = params.get("error") ?? "";
  const prefillEmail = params.get("email") ?? "";
  const isNoAccount = errorCode === "google_no_account";
  const urlError = isNoAccount
    ? ""
    : errorCode === "google_account_exists" && prefillEmail
      ? `An account for ${prefillEmail} already exists. Sign in below.`
      : URL_ERRORS[errorCode];

  const [email, setEmail] = useState(isNoAccount ? "" : prefillEmail);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState(urlError ?? "");
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);
  const [config, setConfig] = useState<AuthConfig | null>(null);
  const [lastMethod, setLastMethod] = useState<AuthMethod | null>(null);

  useEffect(() => {
    setLastMethod(getLastAuthMethod());
  }, []);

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

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const found: typeof errors = {};
    if (!email.trim()) found.email = "Enter your email address.";
    else if (!email.includes("@")) found.email = "Enter a valid email address.";
    if (!password) found.password = "Enter your password.";
    setErrors(found);
    setFormError("");
    if (found.email || found.password) return;

    setLoading(true);
    try {
      const session = await api.login(email.trim(), password);
      setSession(session.token);
      setLastAuthMethod("email");
      track("login", { method: "email" });
      router.replace(next);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      setLoading(false);
    }
  };

  const signupHref =
    next === "/dashboard"
      ? prefillEmail
        ? `/signup?email=${encodeURIComponent(prefillEmail)}`
        : "/signup"
      : `/signup?next=${encodeURIComponent(next)}${prefillEmail ? `&email=${encodeURIComponent(prefillEmail)}` : ""}`;

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your Cogpite workspace."
      banner={
        isNoAccount ? (
          <Notice tone="info">
            <div className="space-y-3">
              <p>
                No Cogpite account exists for{" "}
                {prefillEmail ? <strong className="font-medium text-slate-900 dark:text-white">{prefillEmail}</strong> : "that Google email"}{" "}
                yet.
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                {config?.googleEnabled && (
                  <a
                    href={api.googleUrl(next, "signup")}
                    className="inline-flex h-8 items-center justify-center rounded-md bg-slate-900 px-3 text-[13px] font-medium text-white transition-colors hover:bg-black dark:bg-white dark:text-slate-900"
                  >
                    Create account with Google
                  </a>
                )}
                <Link
                  href={signupHref}
                  className="inline-flex h-8 items-center justify-center rounded-md border border-slate-300 bg-white px-3 text-[13px] font-medium text-slate-800 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                >
                  Sign up with email
                </Link>
              </div>
            </div>
          </Notice>
        ) : undefined
      }
      footer={
        <>
          New to Cogpite?{" "}
          <Link href={signupHref} className={linkClass}>Create an account</Link>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        {formError && <Notice>{formError}</Notice>}
        <TextField
          label="Email"
          name="email"
          type="email"
          value={email}
          onChange={setEmail}
          error={errors.email}
          autoComplete="username"
          inputMode="email"
          autoFocus
          required
        />
        <PasswordField
          label="Password"
          name="password"
          value={password}
          onChange={setPassword}
          error={errors.password}
          autoComplete="current-password"
          required
          labelAside={
            config?.resetEnabled ? (
              <Link href="/forgot-password" className="text-[13px] text-slate-500 underline-offset-4 hover:text-slate-900 hover:underline dark:text-slate-400 dark:hover:text-slate-100">
                Forgot password?
              </Link>
            ) : undefined
          }
        />
        <SubmitButton loading={loading} loadingText="Signing in" badge={lastMethod === "email" ? "Last used" : undefined}>
          Sign in
        </SubmitButton>
      </form>

      {config?.googleEnabled && (
        <div className="auth-fade">
          <OrDivider />
          <GoogleButton
            href={api.googleUrl(next, "login")}
            badge={!isNoAccount && lastMethod === "google" ? "Last used" : undefined}
          />
        </div>
      )}
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
