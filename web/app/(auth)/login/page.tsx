"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, ApiError, type AuthConfig } from "@/lib/api";
import { clearSession, getToken, safeNext, setSession } from "@/lib/auth";
import { track } from "@/lib/analytics";
import { AuthShell } from "@/components/auth/AuthShell";
import { CogpiteLoader } from "@/components/ui/CogpiteLoader";
import { GoogleButton, linkClass, Notice, OrDivider, PasswordField, SubmitButton, TextField } from "@/components/auth/ui";

const URL_ERRORS: Record<string, string> = {
  google_unavailable: "Google sign in is not available right now. Use your email and password.",
  google_cancelled: "Google sign in was cancelled.",
  google_failed: "We could not sign you in with Google. Try again or use your email and password.",
};

function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const urlError = URL_ERRORS[params.get("error") ?? ""];

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState(urlError ?? "");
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
      track("login", { method: "email" });
      router.replace(next);
    } catch (err) {
      setFormError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      setLoading(false);
    }
  };

  const signupHref = next === "/dashboard" ? "/signup" : `/signup?next=${encodeURIComponent(next)}`;

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to your Cogpite workspace."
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
        <SubmitButton loading={loading} loadingText="Signing in">Sign in</SubmitButton>
      </form>

      {config?.googleEnabled && (
        <div className="auth-fade">
          <OrDivider />
          <GoogleButton href={api.googleUrl(next)} />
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
