"use client";

import { Suspense, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { safeNext, setLastAuthMethod, setSession } from "@/lib/auth";
import { track } from "@/lib/analytics";
import { askForProfile } from "@/components/WelcomeCard";
import { Spinner } from "@/components/auth/ui";

// Google sign in lands here as /oauth/callback?next=/path#token=...
// The token travels in the URL fragment, so it is never sent to a server or written to logs.
function Finish() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get("next"));
  const isNew = params.get("new") === "1"; // set by the API only when Google created the account
  const handled = useRef(false);

  useEffect(() => {
    // The token is wiped from the URL below, so a second run (React runs effects twice in
    // development) must not read it again and mistake the missing token for a failed sign in.
    if (handled.current) return;
    handled.current = true;
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    window.history.replaceState(null, "", window.location.pathname);
    if (!token) {
      router.replace("/login?error=google_failed");
      return;
    }
    setSession(token);
    setLastAuthMethod("google");
    if (isNew) {
      askForProfile();
    }
    track(isNew ? "sign_up" : "login", { method: "google" });
    router.replace(next);
  }, [router, next, isNew]);

  return (
    <div className="flex min-h-screen items-center justify-center gap-3 text-sm text-slate-500">
      <Spinner /> Signing you in
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense fallback={null}>
      <Finish />
    </Suspense>
  );
}
