"use client";

import { Suspense, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { safeNext, setSession } from "@/lib/auth";
import { Spinner } from "@/components/auth/ui";

// Google sign in lands here as /oauth/callback?next=/path#token=...
// The token travels in the URL fragment, so it is never sent to a server or written to logs.
function Finish() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get("next"));

  useEffect(() => {
    const token = new URLSearchParams(window.location.hash.slice(1)).get("token");
    window.history.replaceState(null, "", window.location.pathname);
    if (!token) {
      router.replace("/login?error=google_failed");
      return;
    }
    setSession(token);
    router.replace(next);
  }, [router, next]);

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
