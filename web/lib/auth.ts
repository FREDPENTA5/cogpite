// Session helpers shared by the auth pages, the API client and the dashboard.
//
// The API lives on another origin (Render), so a cookie set here is never sent to it.
// We keep the session token in a cookie on this site and send it as a Bearer header.
// The cookie is readable by scripts, which is what lets the client attach the header and
// open the notification socket. The server stores only a hash of the token, every
// session expires after 30 days, and signing out deletes it on the server too.

export const SESSION_COOKIE = "session_token";
const SESSION_DAYS = 30;

export function getToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${SESSION_COOKIE}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function setSession(token: string): void {
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SESSION_COOKIE}=${encodeURIComponent(token)}; path=/; max-age=${SESSION_DAYS * 86400}; SameSite=Lax${secure}`;
}

export function clearSession(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${SESSION_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

/** Only same-site relative paths are allowed as a post sign-in destination (no open redirects). */
export function safeNext(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  return value;
}
