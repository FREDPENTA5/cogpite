import { clearSession, getToken } from "@/lib/auth";

const BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";

/** Error thrown for any non-2xx API response. `field` is set when the server blames one input. */
export class ApiError extends Error {
  status: number;
  field?: string;
  constructor(status: number, message: string, field?: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.field = field;
  }
}

// A 401 from these means "wrong credentials", not "your session ended".
const NO_REDIRECT_ON_401 = ["/auth/login", "/auth/signup", "/auth/forgot", "/auth/reset", "/auth/config"];

function parseDetail(body: unknown, status: number): { message: string; field?: string } {
  const detail = (body as { detail?: unknown } | null)?.detail;
  if (typeof detail === "string") return { message: detail };
  if (detail && typeof detail === "object" && !Array.isArray(detail)) {
    const d = detail as { message?: string; field?: string };
    if (d.message) return { message: d.message, field: d.field };
  }
  if (Array.isArray(detail) && detail[0]?.msg) return { message: String(detail[0].msg) };
  return { message: status >= 500 ? "Something went wrong on our side. Try again in a moment." : `Request failed (${status}).` };
}

// A 404 on an auth route means the web app is talking to an API that does not have it:
// an old deploy, or NEXT_PUBLIC_API_URL pointing at the wrong place. Say which host answered.
function missingRouteMessage(): string {
  let host = BASE;
  try { host = new URL(BASE).host; } catch { /* keep raw value */ }
  return `The sign in service could not be reached (404 from ${host}). If you run this site, check that the API is deployed and that NEXT_PUBLIC_API_URL points to it.`;
}

let redirectingToLogin = false;

async function fetchWithRetry(url: string, init: RequestInit, retries: number): Promise<Response> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, init);
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt < retries) {
        await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
        continue;
      }
      return res;
    } catch (err) {
      lastErr = err;
      if (attempt < retries) {
        await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
        continue;
      }
    }
  }
  throw lastErr;
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const token = getToken();
  if (token && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${token}`);

  const method = (init.method ?? "GET").toUpperCase();
  const retries = method === "GET" ? 2 : path.startsWith("/auth/") ? 1 : 0;

  let res: Response;
  try {
    res = await fetchWithRetry(`${BASE}${path}`, { ...init, headers }, retries);
  } catch {
    throw new ApiError(0, "Cannot reach Cogpite right now. Check your connection and try again.");
  }

  if (!res.ok) {
    let body: unknown = null;
    try { body = await res.json(); } catch { /* non-JSON error body */ }
    if (res.status === 401 && typeof window !== "undefined" && !NO_REDIRECT_ON_401.includes(path)) {
      // Only clear if the failed token is still the active session (prevents race conditions).
      const current = getToken();
      if (!token || current === token) {
        clearSession();
        const here = window.location.pathname + window.location.search;
        if (!redirectingToLogin && !window.location.pathname.startsWith("/login")) {
          redirectingToLogin = true;
          window.location.assign(`/login?next=${encodeURIComponent(here)}`);
        }
      }
    }
    const { message, field } = parseDetail(body, res.status);
    const routeMissing = res.status === 404 && path.startsWith("/auth/") && (body as { detail?: unknown } | null)?.detail === "Not Found";
    throw new ApiError(res.status, routeMissing || (res.status === 404 && body === null) ? missingRouteMessage() : message, field);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

// ── Types ──────────────────────────────────────────────────────────────────────

export type BudgetTier = "SMALL" | "MEDIUM" | "LARGE" | "ENTERPRISE";
export type Complexity = "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
export type RfpStatus = "PENDING" | "PROCESSING" | "COMPLETE" | "FAILED";
export type PlanTier = "LOCAL_SCOUT" | "ENTERPRISE_HUNTER";
export type WorkspaceRole = "OWNER" | "ADMIN" | "MEMBER";

export interface Rfp {
  id: string;
  title: string;
  issuingAgency: string | null;
  country: string | null;
  region: string | null;
  publishedAt: string | null;
  deadline: string | null;
  budgetMin: number | null;
  budgetMax: number | null;
  budgetCurrency: string;
  budgetTier: BudgetTier | null;
  complexity: Complexity | null;
  summary: string | null;
  techStack: string[];
  categories: string[];
  confidenceScore: number | null;
  status: RfpStatus;
  saved?: boolean;
  isSaved?: boolean;
  /** Unpaid workspace: only teaser fields are sent. */
  locked?: boolean;
}

export type Stage = "REVIEWING" | "PREPARING" | "SUBMITTED" | "WON" | "LOST";

export interface Fit {
  level: "strong" | "good" | "possible" | null;
  score: number;
  reasons: string[];
  cautions: string[];
  daysLeft: number | null;
}

export type TodayTender = Rfp & { fit: Fit; freeThisWeek?: boolean };

export interface MatchProfile {
  services: string[];
  countries: string[];
  budgetTiers?: BudgetTier[];
  techStack?: string[];
}

export interface TodayResponse {
  profile: MatchProfile;
  services: { id: string; label: string }[];
  countries: string[];
  budgetTiers?: BudgetTier[];
  techStacks?: string[];
  matches: TodayTender[];
  others: TodayTender[];
  counts: { matches: number; open: number; closingThisWeek: number };
  locked: boolean;
}

export interface SavedRfp {
  stage?: Stage;
  id: string;
  rfp: Rfp;
  notes: string | null;
  savedById: string;
  createdAt: string;
}

export interface Alert {
  id: string;
  name: string;
  active: boolean;
  filters: {
    budgetTier?: BudgetTier[];
    complexity?: Complexity[];
    country?: string;
    techStack?: string[];
    categories?: string[];
  };
  recentMatches: number;
  createdAt: string;
}

export interface Notification {
  id: string;
  title: string;
  body: string | null;
  read: boolean;
  rfpId: string | null;
  alertId: string | null;
  createdAt: string;
}

export interface Workspace {
  id: string;
  name: string;
  slug: string;
  plan: PlanTier;
  seats: number;
  billingProvider?: string | null;
  planExpiresAt?: string | null;
  bachsCustomerId?: string | null;
  paid?: boolean;
  locked?: boolean;
}

export interface BillingOptions {
  card: {
    enabled: boolean;
    provider: string;
    currency: string;
    plans: Record<PlanTier, { amountUsd: number }>;
  };
  mobileMoney: {
    enabled: boolean;
    provider: string;
    currency: string;
    periodDays: number;
    maxCollectionUgx?: number;
    networks: string[];
    plans: Record<PlanTier, { amountUgx: number }>;
  };
}

export type MobileMoneyStatus = "PENDING" | "PROCESSING" | "COMPLETED" | "FAILED";

export interface MobileMoneyCheckoutResult {
  reference: string;
  transactionUuid: string | null;
  status: MobileMoneyStatus;
  plan: PlanTier;
  amountUgx: number;
  currency: string;
  phoneNumber: string;
  provider: string | null;
}

export interface MobileMoneyStatusResult extends MobileMoneyCheckoutResult {
  failureReason: string | null;
  workspacePlan: PlanTier | null;
  planExpiresAt: string | null;
}

export interface Member {
  id: string;
  name: string | null;
  email: string;
  role: WorkspaceRole;
  lastSeenAt: string | null;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string | null;
  email: string;
  role: WorkspaceRole;
  workspaceId: string;
  hasPassword?: boolean;
  notificationPrefs?: {
    digest?: "off" | "daily" | "weekly";
    alertEmails?: boolean;
  } | null;
  workspace?: { id: string; name: string; slug: string; plan: PlanTier | null } | null;
}

export interface AuthSession {
  token: string;
  expiresAt: string;
  user: UserProfile;
  workspace: { id: string; name: string; slug: string; plan: PlanTier | null } | null;
}

export interface AuthConfig {
  googleEnabled: boolean;
  resetEnabled: boolean;
}

export interface InviteResult extends Member {
  emailed: boolean;
  inviteLink?: string;
}

export interface CategoryStat {
  category: string;
  count: number;
}

export interface TechStackStat {
  tech: string;
  count: number;
}

export interface AnalyticsData {
  total_complete: number;
  avg_confidence: number;
  deadline_this_week: number;
  by_budget_tier: { tier: string; count: number }[];
  by_complexity: { complexity: string; count: number }[];
  by_country: { country: string; count: number }[];
  rfps_over_time: { date: string; count: number }[];
  top_agencies: { agency: string; count: number }[];
  by_category: { category: string; count: number }[];
}

export interface RfpListResponse {
  data: Rfp[];
  nextCursor: string | null;
}

export interface RfpFilters {
  q?: string;
  budgetTier?: string | string[];
  complexity?: string | string[];
  country?: string | string[];
  deadline_before?: string;
  techStack?: string | string[];
  categories?: string | string[];
  cursor?: string;
}

export interface TenderStats {
  total_imported: number;
  by_status: { pending: number; processing: number; complete: number };
}

/** Repeats a key for each value (?categories=A&categories=B), which is how the API reads lists. */
function toQuery(params: RfpFilters): string {
  const q = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    for (const v of Array.isArray(value) ? value : [value]) {
      if (v) q.append(key, v);
    }
  }
  return q.toString();
}

// ── API client ─────────────────────────────────────────────────────────────────

export const api = {
  // RFPs
  listRfps: (params: RfpFilters) => apiFetch<RfpListResponse>("/rfps?" + toQuery(params)),
  getRfp: (id: string) => apiFetch<Rfp>(`/rfps/${id}`),
  saveRfp: (id: string) => apiFetch<{ saved: boolean }>(`/rfps/${id}/save`, { method: "POST" }),
  updateNotes: (id: string, notes: string) =>
    apiFetch<{ notes: string | null }>(`/rfps/${id}/notes`, { method: "PATCH", body: JSON.stringify({ notes }) }),
  today: () => apiFetch<TodayResponse>("/rfps/today"),
  setMatchProfile: (data: MatchProfile) =>
    apiFetch<MatchProfile>("/rfps/profile", { method: "PUT", body: JSON.stringify(data) }),
  skipRfp: (id: string, undo = false) =>
    apiFetch<{ skipped: boolean }>(`/rfps/${id}/skip${undo ? "?undo=true" : ""}`, { method: "POST" }),
  setStage: (id: string, stage: Stage) =>
    apiFetch<{ stage: Stage }>(`/rfps/${id}/stage`, { method: "PATCH", body: JSON.stringify({ stage }) }),
  listSaved: (sort?: string) =>
    apiFetch<SavedRfp[]>(`/rfps/saved/list${sort ? `?sort=${sort}` : ""}`),

  // Tender sync (the sync trigger is admin only on the server)
  tenderStats: () => apiFetch<TenderStats>("/tenders/stats"),
  syncTenders: () => apiFetch<{ status: string; message?: string }>("/tenders/sync", { method: "POST" }),

  // Meta / analytics
  listCategories: () => apiFetch<CategoryStat[]>("/rfps/meta/categories"),
  listTechStacks: () => apiFetch<TechStackStat[]>("/rfps/meta/tech-stacks"),
  getAnalytics: async (): Promise<AnalyticsData> => {
    const d = await apiFetch<AnalyticsData>("/rfps/meta/analytics");
    // An API deploy that is a step behind may omit a series; the charts need an array either way.
    return {
      ...d,
      by_budget_tier: d.by_budget_tier ?? [], by_complexity: d.by_complexity ?? [], by_country: d.by_country ?? [],
      rfps_over_time: d.rfps_over_time ?? [], top_agencies: d.top_agencies ?? [], by_category: d.by_category ?? [],
    };
  },

  // Alerts
  listAlerts: () => apiFetch<Alert[]>("/alerts"),
  createAlert: (data: { name: string; filters: Alert["filters"] }) =>
    apiFetch<Alert>("/alerts", { method: "POST", body: JSON.stringify(data) }),
  toggleAlert: (id: string, active: boolean) =>
    apiFetch<Alert>(`/alerts/${id}/toggle`, { method: "PATCH", body: JSON.stringify({ active }) }),
  deleteAlert: (id: string) => apiFetch<void>(`/alerts/${id}`, { method: "DELETE" }),

  // Notifications
  listNotifications: () => apiFetch<Notification[]>("/notifications"),
  markNotificationRead: (id: string) =>
    apiFetch<void>(`/notifications/${id}/read`, { method: "PATCH" }),
  markAllRead: () => apiFetch<void>("/notifications/read-all", { method: "PATCH" }),

  // Workspace
  getWorkspace: () => apiFetch<Workspace>("/workspace"),
  updateWorkspace: (data: Partial<Pick<Workspace, "name" | "slug">>) =>
    apiFetch<Workspace>("/workspace", { method: "PATCH", body: JSON.stringify(data) }),
  listMembers: () => apiFetch<Member[]>("/workspace/members"),
  inviteMember: (email: string, role: WorkspaceRole) =>
    apiFetch<InviteResult>("/workspace/invite", { method: "POST", body: JSON.stringify({ email, role }) }),
  removeMember: (userId: string) =>
    apiFetch<void>(`/workspace/members/${userId}`, { method: "DELETE" }),

  // Auth / profile
  getProfile: () => apiFetch<UserProfile>("/auth/me"),
  updateProfile: (data: { name?: string; notificationPrefs?: Record<string, unknown> }) =>
    apiFetch<UserProfile>("/auth/me", { method: "PATCH", body: JSON.stringify(data) }),
  changePassword: (data: { current_password: string; new_password: string }) =>
    apiFetch<void>("/auth/password", { method: "PATCH", body: JSON.stringify(data) }),
  login: (email: string, password: string) =>
    apiFetch<AuthSession>("/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  signup: (data: { name: string; email: string; password: string; workspaceName?: string }) =>
    apiFetch<AuthSession>("/auth/signup", { method: "POST", body: JSON.stringify(data) }),
  logout: () => apiFetch<void>("/auth/logout", { method: "POST" }),
  authConfig: () => apiFetch<AuthConfig>("/auth/config"),
  forgotPassword: (email: string) =>
    apiFetch<void>("/auth/forgot", { method: "POST", body: JSON.stringify({ email }) }),
  resetPassword: (token: string, password: string) =>
    apiFetch<AuthSession>("/auth/reset", { method: "POST", body: JSON.stringify({ token, password }) }),
  googleUrl: (next?: string, intent: "login" | "signup" = "login") => {
    const qs = new URLSearchParams({ intent });
    if (next) qs.set("next", next);
    return `${BASE}/auth/google?${qs.toString()}`;
  },

  // Public digest signup (no account needed)
  subscribeDigest: (email: string, market: string) =>
    apiFetch<{ subscribed: boolean; emailEnabled: boolean }>("/digest/subscribe", { method: "POST", body: JSON.stringify({ email, market }) }),

  confirmDigest: (token: string) =>
    apiFetch<{ confirmed: boolean }>("/digest/confirm", { method: "POST", body: JSON.stringify({ token }) }),
  unsubscribeDigest: (token: string) =>
    apiFetch<{ unsubscribed: boolean }>("/digest/unsubscribe", { method: "POST", body: JSON.stringify({ token }) }),

  // Billing
  billingOptions: () => apiFetch<BillingOptions>("/billing/options"),
  checkout: (plan: PlanTier) =>
    apiFetch<{ url: string }>("/billing/checkout", {
      method: "POST",
      body: JSON.stringify({ plan }),
    }),
  mobileMoneyCheckout: (plan: PlanTier, phone_number: string) =>
    apiFetch<MobileMoneyCheckoutResult>("/billing/mobile-money/checkout", {
      method: "POST",
      body: JSON.stringify({ plan, phone_number }),
    }),
  mobileMoneyStatus: (reference: string) =>
    apiFetch<MobileMoneyStatusResult>(`/billing/mobile-money/${encodeURIComponent(reference)}`),
  portal: () => apiFetch<{ url: string }>("/billing/portal", { method: "POST" }),
};
