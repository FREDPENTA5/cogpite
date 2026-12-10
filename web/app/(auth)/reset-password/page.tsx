"use client";

import { Suspense, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { api, ApiError } from "@/lib/api";
import { setSession } from "@/lib/auth";
import { AuthShell } from "@/components/auth/AuthShell";
import { linkClass, Notice, PasswordField, SubmitButton } from "@/components/auth/ui";

// The token carries its purpose in a readable first segment; only used to pick friendlier wording.
function isInvite(token: string): boolean {
  try {
    const body = token.split(".")[0].replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(body + "=".repeat((4 - (body.length % 4)) % 4))).p === "invite";
  } catch {
    return false;
  }
}

function ResetForm() {
  const router = useRouter();
  const token = useSearchParams().get("token") ?? "";
  const invite = useMemo(() => isInvite(token), [token]);

  const [password, setPassword] = useState("");
  const [fieldError, setFieldError] = useState("");
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(!token);
  const [loading, setLoading] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError("");
    if (password.length < 8) { setFieldError("Use at least 8 characters."); return; }
    setFieldError("");
    setLoading(true);
    try {
      const session = await api.resetPassword(token, password);
      setSession(session.token);
      router.replace("/dashboard");
    } catch (err) {
      if (err instanceof ApiError && err.field === "password") setFieldError(err.message);
      else if (err instanceof ApiError && err.field === "token") setExpired(true);
      else setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
      setLoading(false);
    }
  };

  if (expired) {
    return (
      <AuthShell
        title="This link has expired"
        subtitle="Reset links work once and expire after an hour. Request a new one to continue."
        footer={<Link href="/login" className={linkClass}>Back to sign in</Link>}
      >
        <Link
          href="/forgot-password"
          className="flex h-11 w-full items-center justify-center rounded-lg bg-[#111] text-[15px] font-medium text-white transition hover:bg-[#2b2b2b] dark:bg-white dark:text-[#111]"
        >
          Request a new link
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={invite ? "Set your password" : "Choose a new password"}
      subtitle={invite ? "You have been invited to a Cogpite workspace. Pick a password to join." : "You will be signed in on this device once it is saved."}
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        {error && <Notice>{error}</Notice>}
        <PasswordField
          label="New password"
          name="password"
          value={password}
          onChange={setPassword}
          error={fieldError}
          autoComplete="new-password"
          hint="Use at least 8 characters."
          showStrength
          autoFocus
          required
        />
        <SubmitButton loading={loading} loadingText="Saving">{invite ? "Join workspace" : "Save password"}</SubmitButton>
      </form>
    </AuthShell>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={null}>
      <ResetForm />
    </Suspense>
  );
}
