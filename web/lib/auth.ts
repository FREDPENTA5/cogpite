// Session helpers shared by the auth pages, the API client, and the dashboard.
//
// Dual-layer persistence (cookie + localStorage backup):
// - The cookie (`session_token`) lets Next.js middleware gate `/dashboard/*` at the edge
//   without a flash of unauthenticated UI, and shares across `cogpite.com` + `www.cogpite.com`.
// - The `localStorage` mirror ensures mobile -> "Desktop site" reloads or strict browser
//   cookie policies never silently sign the user out; `getToken()` auto-restores the cookie.
// - The API validates the token hash on every request; signing out revokes it server-side.

export const SESSION_COOKIE = "session_token";
const STORAGE_KEY = "cogpite_session_token";
const LAST_METHOD_KEY = "cogpite_last_auth_method";
const SESSION_DAYS = 30;

export type AuthMethod = "email" | "google";

export function setLastAuthMethod(method: AuthMethod): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LAST_METHOD_KEY, method);
  } catch { /* ignore */ }
}

export function getLastAuthMethod(): AuthMethod | null {
  if (typeof window === "undefined") return null;
  try {
    const v = window.localStorage.getItem(LAST_METHOD_KEY);
    return v === "email" || v === "google" ? v : null;
  } catch {
    return null;
  }
}

function cookieDomainAttr(): string {
  if (typeof window === "undefined") return "";
  const host = window.location.hostname.toLowerCase();
  if (host === "cogpite.com" || host.endsWith(".cogpite.com")) {
    return "; domain=.cogpite.com";
  }
  return "";
}

function writeCookie(token: string): void {
  if (typeof document === "undefined") return;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  const domain = cookieDomainAttr();
  document.cookie = `${SESSION_COOKIE}=${encodeURIComponent(token)}; path=/; max-age=${SESSION_DAYS * 86400}; SameSite=Lax${secure}${domain}`;
}

function readCookie(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${SESSION_COOKIE}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

function readStorage(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getToken(): string | null {
  const fromCookie = readCookie();
  if (fromCookie) {
    // Keep localStorage mirror in sync if it was cleared independently.
    if (typeof window !== "undefined") {
      try {
        if (window.localStorage.getItem(STORAGE_KEY) !== fromCookie) {
          window.localStorage.setItem(STORAGE_KEY, fromCookie);
        }
      } catch { /* private browsing / quota */ }
    }
    return fromCookie;
  }

  // Cookie missing (e.g., mobile "Desktop site" switch) — recover from localStorage.
  const fromStorage = readStorage();
  if (fromStorage) {
    writeCookie(fromStorage);
    return fromStorage;
  }
  return null;
}

export function setSession(token: string): void {
  writeCookie(token);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, token);
    } catch { /* ignore storage errors */ }
  }
}

export function clearSession(): void {
  if (typeof document !== "undefined") {
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    // Clear both host-only and shared apex domain cookies cleanly.
    document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; SameSite=Lax${secure}`;
    const domain = cookieDomainAttr();
    if (domain) {
      document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; SameSite=Lax${secure}${domain}`;
    }
  }
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch { /* ignore */ }
  }
}

/** Only same-site relative paths are allowed as a post sign-in destination (no open redirects). */
export function safeNext(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}
