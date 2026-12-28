"use client";

import { Suspense, useEffect, useId, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { User, Building2, Users, Bell, CreditCard, Smartphone, Loader2, Trash2, Check } from "lucide-react";
import {
  api,
  ApiError,
  type BillingOptions, type PlanTier,
  type MobileMoneyCheckoutResult,
  type UserProfile,
  type Workspace,
  type Member,
  type WorkspaceRole,
} from "@/lib/api";
import { track } from "@/lib/analytics";
import { useToast } from "@/components/ui/Toast";
import { H2, INPUT, PAGE, PANEL, PRIMARY, QUIET, SECONDARY, chip } from "@/components/dashboard/shared";

type Tab = "profile" | "workspace" | "team" | "notifications" | "billing";
const VALID_TABS: Tab[] = ["profile", "workspace", "team", "notifications", "billing"];

const TABS: { key: Tab; label: string; icon: React.ElementType }[] = [
  { key: "profile",       label: "Profile",       icon: User },
  { key: "workspace",     label: "Workspace",     icon: Building2 },
  { key: "team",          label: "Team",          icon: Users },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "billing",       label: "Billing",       icon: CreditCard },
];

function Field({ label, htmlFor, children }: { label: string; htmlFor?: string; children: React.ReactNode }) {
  return (
    <div>
      {htmlFor ? (
        <label htmlFor={htmlFor} className="mb-2 block text-small font-normal">{label}</label>
      ) : (
        <p className="mb-2 text-small font-normal">{label}</p>
      )}
      {children}
    </div>
  );
}

function Input({ id, value, onChange, placeholder, type = "text", disabled = false }: {
  id?: string; value: string; onChange?: (v: string) => void; placeholder?: string; type?: string; disabled?: boolean;
}) {
  return (
    <input id={id} type={type} value={value} onChange={(e) => onChange?.(e.target.value)} placeholder={placeholder} disabled={disabled}
      className={`${INPUT} disabled:cursor-not-allowed disabled:bg-fill disabled:text-muted`} />
  );
}

function SaveButton({ onClick, saving, saved }: { onClick: () => void; saving: boolean; saved: boolean }) {
  return (
    <button type="button" onClick={onClick} disabled={saving}
      className={PRIMARY}>
      {saved ? <><Check className="h-3.5 w-3.5" /> Saved</> : saving ? "Saving..." : "Save changes"}
    </button>
  );
}

function ProfileTab() {
  const { toast } = useToast();
  const nameId = useId();
  const emailId = useId();
  const curPwId = useId();
  const newPwId = useId();
  const confPwId = useId();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => {
    api.getProfile()
      .then((p) => { setProfile(p); setName(p.name ?? ""); })
      .catch(() => setSaveError("Could not load your profile."));
  }, []);

  const handleSave = async () => {
    setSaveError("");
    setSaving(true);
    try {
      await api.updateProfile({ name });
      setSaved(true);
      toast("Profile saved");
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not save your profile. Try again.");
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async () => {
    setPwError("");
    if (newPw !== confirmPw) { setPwError("Passwords do not match"); return; }
    if (newPw.length < 8) { setPwError("Password must be at least 8 characters"); return; }
    setPwSaving(true);
    try {
      await api.changePassword({ current_password: currentPw, new_password: newPw });
      setCurrentPw(""); setNewPw(""); setConfirmPw("");
      toast("Password updated");
    } catch (err) { setPwError(err instanceof Error ? err.message : "Could not update your password"); }
    finally { setPwSaving(false); }
  };

  if (!profile && !saveError) return <div className="h-32 animate-pulse rounded-control bg-fill motion-reduce:animate-none" />;

  return (
    <div className="space-y-8">
      <div className="space-y-4 max-w-md">
        <h2 className={H2}>Personal information</h2>
        <Field label="Full name" htmlFor={nameId}><Input id={nameId} value={name} onChange={setName} placeholder="Your name" /></Field>
        <Field label="Email" htmlFor={emailId}><Input id={emailId} value={profile?.email ?? ""} disabled /></Field>
        {saveError && <p role="alert" className="text-small font-normal text-urgent">{saveError}</p>}
        <SaveButton onClick={handleSave} saving={saving} saved={saved} />
      </div>

      <div className="h-1 max-w-md rounded-full bg-fill" />

      <div className="space-y-4 max-w-md">
        <h2 className={H2}>Change password</h2>
        <Field label="Current password" htmlFor={curPwId}><Input id={curPwId} type="password" value={currentPw} onChange={setCurrentPw} /></Field>
        <Field label="New password" htmlFor={newPwId}><Input id={newPwId} type="password" value={newPw} onChange={setNewPw} /></Field>
        <Field label="Confirm new password" htmlFor={confPwId}><Input id={confPwId} type="password" value={confirmPw} onChange={setConfirmPw} /></Field>
        {pwError && <p role="alert" className="text-meta font-normal text-urgent">{pwError}</p>}
        <button type="button" onClick={handlePasswordChange} disabled={!currentPw || !newPw || pwSaving}
          className={PRIMARY}>
          {pwSaving ? "Updating..." : "Update password"}
        </button>
      </div>
    </div>
  );
}

function WorkspaceTab() {
  const { toast } = useToast();
  const wsNameId = useId();
  const slugId = useId();
  const [ws, setWs] = useState<Workspace | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getWorkspace()
      .then((w) => { setWs(w); setName(w.name); setSlug(w.slug); })
      .catch(() => setError("Could not load workspace details."));
  }, []);

  const handleSave = async () => {
    setError("");
    setSaving(true);
    try {
      await api.updateWorkspace({ name, slug });
      setSaved(true);
      toast("Workspace saved");
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save workspace settings. Try again.");
    } finally {
      setSaving(false);
    }
  };

  if (!ws && !error) return <div className="h-32 animate-pulse rounded-control bg-fill motion-reduce:animate-none" />;

  return (
    <div className="space-y-4 max-w-md">
      <h2 className={H2}>Workspace settings</h2>
      <Field label="Workspace name" htmlFor={wsNameId}><Input id={wsNameId} value={name} onChange={setName} /></Field>
      <Field label="Slug (URL identifier)" htmlFor={slugId}>
        <div className="flex items-center gap-2">
          <span className="text-small text-muted shrink-0">cogpite.com/</span>
          <Input id={slugId} value={slug} onChange={(v) => setSlug(v.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} />
        </div>
      </Field>
      {ws && !ws.locked && (
        <Field label="Plan">
          <span className={`inline-flex items-center rounded-full px-3 py-1.5 text-small font-medium text-white ${ws.plan === "ENTERPRISE_HUNTER" ? "bg-brand" : "bg-ink"}`}>
            {ws.plan === "ENTERPRISE_HUNTER" ? "Enterprise Hunter" : "Local Scout"}
          </span>
        </Field>
      )}
      {error && <p role="alert" className="text-small font-normal text-urgent">{error}</p>}
      <SaveButton onClick={handleSave} saving={saving} saved={saved} />
    </div>
  );
}

function TeamTab() {
  const { toast } = useToast();
  const [members, setMembers] = useState<Member[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<WorkspaceRole>("MEMBER");
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [inviteNote, setInviteNote] = useState("");
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null);
  const [removingId, setRemovingId] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.listMembers(), api.getProfile()])
      .then(([m, p]) => { setMembers(m); setProfile(p); })
      .catch(() => setError("Could not load team members."));
  }, []);

  const handleInvite = async () => {
    if (!email) return;
    setError(""); setInviteLink(""); setInviteNote(""); setInviting(true);
    try {
      const invited = await api.inviteMember(email, role);
      setMembers((prev) => [...prev, invited]);
      if (invited.inviteLink) {
        setInviteLink(invited.inviteLink);
        setInviteNote(`No email service is set up, so share this link with ${invited.email}. It works for 7 days.`);
      } else {
        setInviteNote(`Invitation sent to ${invited.email}.`);
        toast(`Invitation sent to ${invited.email}`);
      }
      setEmail(""); setRole("MEMBER");
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to invite. Check the email address."); }
    finally { setInviting(false); }
  };

  const handleRemove = async (userId: string) => {
    setError("");
    setRemovingId(userId);
    try {
      await api.removeMember(userId);
      setMembers((prev) => prev.filter((m) => m.id !== userId));
      setConfirmRemoveId(null);
      toast("Team member removed", "info");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove this member.");
    } finally {
      setRemovingId(null);
    }
  };

  const canManage = profile?.role === "OWNER" || profile?.role === "ADMIN";

  return (
    <div className="space-y-6 max-w-2xl">
      {canManage && <div className="space-y-3">
        <h2 className={H2}>Invite team member</h2>
        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="colleague@company.com" type="email" aria-label="Colleague email"
            className={`${INPUT} flex-1`} />
          <select value={role} onChange={(e) => setRole(e.target.value as WorkspaceRole)} aria-label="Role"
            className="h-9 rounded-control border-0 bg-fill px-3 text-body font-normal">
            <option value="MEMBER">Member</option>
            <option value="ADMIN">Admin</option>
          </select>
          <button type="button" onClick={handleInvite} disabled={!email || inviting}
            className={PRIMARY}>
            {inviting ? "Inviting..." : "Invite"}
          </button>
        </div>
        {error && <p role="alert" className="text-meta font-normal text-urgent">{error}</p>}
        {inviteNote && <p className="text-meta text-muted">{inviteNote}</p>}
        {inviteLink && (
          <input readOnly value={inviteLink} aria-label="Invite link" onFocus={(e) => e.currentTarget.select()}
            className="w-full rounded-control bg-fill px-4 py-3 font-mono text-meta" />
        )}
      </div>}

      <div>
        <h2 className={`${H2} mb-3`}>Team members ({members.length})</h2>
        <div className="divide-y divide-[#efefe9]">
          {members.map((member) => {
            const confirming = confirmRemoveId === member.id;
            return (
              <div key={member.id}
                className="flex flex-wrap items-center gap-3 py-3 first:pt-1 last:pb-1">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-control bg-ink text-body font-medium text-white" aria-hidden>
                  {(member.name ?? member.email)[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-small font-medium text-ink truncate">{member.name ?? "No name yet"}</p>
                  <p className="text-meta text-muted truncate">{member.email}</p>
                </div>
                <span className="text-small font-normal capitalize text-muted">
                  {member.role.toLowerCase()}
                </span>
                {canManage && profile?.id !== member.id && member.role !== "OWNER" && (
                  confirming ? (
                    <div className="flex items-center gap-2">
                      <button type="button" disabled={removingId === member.id} onClick={() => handleRemove(member.id)}
                        className="inline-flex h-9 items-center justify-center rounded-control bg-urgent px-3 text-small font-medium text-white disabled:opacity-40">
                        {removingId === member.id ? "Removing..." : "Remove"}
                      </button>
                      <button type="button" onClick={() => setConfirmRemoveId(null)} className={QUIET}>Cancel</button>
                    </div>
                  ) : (
                    <button type="button" onClick={() => setConfirmRemoveId(member.id)}
                      aria-label={`Remove ${member.name ?? member.email}`} className="flex h-9 w-9 items-center justify-center rounded-control bg-fill hover:bg-urgent hover:text-white">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function NotificationsTab() {
  const { toast } = useToast();
  const [loaded, setLoaded] = useState(false);
  const [digest, setDigest] = useState<"off" | "daily" | "weekly">("daily");
  const [alertEmails, setAlertEmails] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getProfile()
      .then((p) => {
        const prefs = p.notificationPrefs;
        if (prefs?.digest === "off" || prefs?.digest === "daily" || prefs?.digest === "weekly") {
          setDigest(prefs.digest);
        }
        if (typeof prefs?.alertEmails === "boolean") {
          setAlertEmails(prefs.alertEmails);
        }
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const handleSave = async () => {
    setError("");
    setSaving(true);
    try {
      await api.updateProfile({ notificationPrefs: { digest, alertEmails } });
      setSaved(true);
      toast("Email preferences saved");
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save preferences. Try again.");
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) return <div className="h-32 animate-pulse rounded-control bg-fill motion-reduce:animate-none" />;

  return (
    <div className="space-y-6 max-w-md">
      <h2 className={H2}>Email preferences</h2>

      <div>
        <p className="text-meta font-medium text-muted mb-2">Email digest frequency</p>
        <div className="space-y-2">
          {([["off","Off"],["daily","Daily summary"],["weekly","Weekly summary"]] as const).map(([v, label]) => (
            <label key={v} className="flex items-center gap-2.5 cursor-pointer">
              <input type="radio" name="digest" checked={digest === v} onChange={() => setDigest(v)}
                className="h-5 w-5 accent-ink" />
              <span className="text-small text-ink">{label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 rounded-control bg-fill p-4">
        <div>
          <p className="text-small font-medium text-ink">Alert match emails</p>
          <p className="text-meta text-muted">Get emailed when an alert matches a new tender</p>
        </div>
        <button type="button" onClick={() => setAlertEmails((v) => !v)}
          role="switch" aria-checked={alertEmails} aria-label="Alert match emails" className={`relative inline-flex h-7 w-12 shrink-0 rounded-full ${alertEmails ? "bg-brand" : "bg-muted"}`}>
          <span className={`mt-1 inline-block h-5 w-5 rounded-full bg-white transition-transform ${alertEmails ? "translate-x-6" : "translate-x-1"}`} />
        </button>
      </div>

      {error && <p role="alert" className="text-small font-normal text-urgent">{error}</p>}
      <SaveButton onClick={handleSave} saving={saving} saved={saved} />
    </div>
  );
}

function detectUgNetwork(raw: string): "MTN MoMo" | "Airtel Money" | null {
  const digits = raw.replace(/[\s\-().+]/g, "");
  const sub = digits.startsWith("256") ? digits.slice(3) : digits.startsWith("0") ? digits.slice(1) : digits;
  if (/^(77|78|76|39)/.test(sub)) return "MTN MoMo";
  if (/^(70|75|74)/.test(sub)) return "Airtel Money";
  return null;
}

function formatUgx(amount: number): string {
  return `UGX ${amount.toLocaleString("en-UG")}`;
}

function BillingTab() {
  const searchParams = useSearchParams();
  const returned = searchParams.get("success") === "true" ? "success" : searchParams.get("canceled") === "true" ? "canceled" : null;
  const [ws, setWs] = useState<Workspace | null>(null);
  const [options, setOptions] = useState<BillingOptions | null>(null);
  const [method, setMethod] = useState<"mobile_money" | "card">("mobile_money");
  const [phone, setPhone] = useState("");
  const [choice, setChoice] = useState<PlanTier>("LOCAL_SCOUT");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [momoPending, setMomoPending] = useState<MobileMoneyCheckoutResult | null>(null);
  const [momoMessage, setMomoMessage] = useState("");
  const [momoSuccess, setMomoSuccess] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let tries = 0;
    api.billingOptions().then((opts) => { if (!cancelled) setOptions(opts); }).catch(() => {});
    // After card checkout the plan is switched by Bachs's webhook a few seconds later, so look again a few times.
    const load = () => {
      api.getWorkspace()
        .then((w) => {
          if (cancelled) return;
          setWs(w);
          if (returned === "success" && !w.paid && tries++ < 5) setTimeout(load, 2500);
        })
        .catch(() => {});
    };
    load();
    return () => { cancelled = true; };
  }, [returned]);

  useEffect(() => {
    if (!momoPending || momoPending.status === "COMPLETED" || momoPending.status === "FAILED") return;
    let cancelled = false;
    let attempts = 0;
    const poll = async () => {
      try {
        const res = await api.mobileMoneyStatus(momoPending.reference);
        if (cancelled) return;
        if (res.status === "COMPLETED") {
          setMomoPending(null);
          setMomoSuccess(true);
          setMomoMessage("");
          track("purchase_completed", { plan: res.plan, method: "mobile_money", provider: "marzpay" });
          const updated = await api.getWorkspace();
          if (!cancelled) setWs(updated);
          return;
        }
        if (res.status === "FAILED") {
          setMomoPending(null);
          setError(res.failureReason || "Mobile Money payment was not completed. Please try again.");
          return;
        }
      } catch {
        // Transient poll error; keep waiting.
      }
      if (!cancelled && attempts++ < 40) {
        setTimeout(poll, 3000);
      }
    };
    const timer = setTimeout(poll, 3000);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [momoPending]);

  const target: PlanTier = ws?.plan === "ENTERPRISE_HUNTER" ? "ENTERPRISE_HUNTER" : choice;

  const redirectTo = async (start: () => Promise<{ url: string }>, fallback: string) => {
    setLoading(true);
    setError("");
    try {
      const { url } = await start();
      window.location.href = url;
    } catch (err) {
      setError(err instanceof ApiError ? err.message : fallback);
      setLoading(false);
    }
  };

  const handleUpgrade = () => {
    track("checkout_started", { plan: target, method: "card", provider: "bachs" });
    return redirectTo(() => api.checkout(target), "Could not start checkout. Try again.");
  };
  const handlePortal = () => redirectTo(() => api.portal(), "Could not open the billing portal. Try again.");

  const handleMobileMoneyPay = async () => {
    setError("");
    setMomoSuccess(false);
    setLoading(true);
    track("checkout_started", { plan: target, method: "mobile_money", provider: "marzpay" });
    try {
      const res = await api.mobileMoneyCheckout(target, phone);
      if (res.status === "COMPLETED") {
        setMomoSuccess(true);
        track("purchase_completed", { plan: target, method: "mobile_money", provider: "marzpay" });
        setWs(await api.getWorkspace());
      } else {
        setMomoPending(res);
        setMomoMessage(`Payment prompt sent to ${res.phoneNumber}. Approve ${formatUgx(res.amountUgx)} with your Mobile Money PIN.`);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not send Mobile Money prompt. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleCheckStatusNow = async () => {
    if (!momoPending) return;
    setError("");
    try {
      const res = await api.mobileMoneyStatus(momoPending.reference);
      if (res.status === "COMPLETED") {
        setMomoPending(null);
        setMomoSuccess(true);
        track("purchase_completed", { plan: target, method: "mobile_money", provider: "marzpay" });
        setWs(await api.getWorkspace());
      } else if (res.status === "FAILED") {
        setMomoPending(null);
        setError(res.failureReason || "Mobile Money payment was not completed. Please try again.");
      } else {
        setMomoMessage(`Still waiting for approval on ${res.phoneNumber}. Enter your Mobile Money PIN on your phone.`);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not check payment status.");
    }
  };

  const isEnterprise = ws?.plan === "ENTERPRISE_HUNTER";
  const isMarzPayWorkspace = ws?.billingProvider === "MARZPAY";
  const priceUgx = options?.mobileMoney.plans[target]?.amountUgx;
  const maxMomoUgx = options?.mobileMoney.maxCollectionUgx ?? 200_000;
  const momoExceedsLimit = typeof priceUgx === "number" && priceUgx > maxMomoUgx;
  const effectiveMethod: "mobile_money" | "card" = momoExceedsLimit ? "card" : method;
  const priceLabel = priceUgx ? formatUgx(priceUgx) : "UGX ...";
  const priceUsd = target === "ENTERPRISE_HUNTER" ? "$499" : "$99";
  const planName = target === "ENTERPRISE_HUNTER" ? "Enterprise Hunter" : "Local Scout";
  const detectedNetwork = detectUgNetwork(phone);
  const formattedExpiry = ws?.planExpiresAt
    ? new Date(ws.planExpiresAt).toLocaleDateString("en-UG", { year: "numeric", month: "short", day: "numeric" })
    : null;

  const features = [
    { label: "Tender alerts", local: "3", enterprise: "Unlimited" },
    { label: "Team seats", local: "2", enterprise: "Unlimited" },
    { label: "Saved tenders", local: "50", enterprise: "Unlimited" },
    { label: "API access", local: "✕", enterprise: "✓" },
    { label: "Priority support", local: "✕", enterprise: "✓" },
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      {(returned === "success" || momoSuccess) && (
        <p role="status" className="rounded-control bg-brand px-4 py-3 font-normal text-white">
          {isEnterprise ? "You are on Enterprise Hunter. Thank you." : "Thanks. Your upgrade is being confirmed and can take a few seconds to show here."}
        </p>
      )}
      {returned === "canceled" && (
        <p role="status" className="rounded-control bg-fill px-4 py-3 font-normal">
          Checkout was canceled. Your plan has not changed.
        </p>
      )}
      <div>
        <h2 className={`${H2} mb-3`}>Current plan</h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-page font-semibold tracking-tight ${isEnterprise ? "text-brand" : "text-ink"}`}>
            {isEnterprise ? "Enterprise Hunter" : ws?.paid ? "Local Scout" : "Not subscribed"}
          </span>
          {isEnterprise && formattedExpiry && (
            <span className="text-meta text-muted">
              Active until {formattedExpiry} (Mobile Money)
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-small border-collapse">
          <thead>
            <tr>
              <th className="text-left text-small font-normal text-muted pb-2 pr-4">Feature</th>
              <th className="text-center text-small font-normal text-muted pb-2 px-4">Local Scout</th>
              <th className="text-center text-small font-normal text-brand pb-2 px-4">Enterprise Hunter</th>
            </tr>
          </thead>
          <tbody className="divide-y-2 divide-fill">
            {features.map((f) => (
              <tr key={f.label}>
                <td className="py-2.5 pr-4 text-ink">{f.label}</td>
                <td className="py-2.5 px-4 text-center text-muted">{f.local}</td>
                <td className="py-2.5 px-4 text-center text-brand font-medium">{f.enterprise}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isEnterprise && !isMarzPayWorkspace ? (
        <button onClick={handlePortal} disabled={loading}
          className={SECONDARY}>
          {loading ? "Redirecting..." : "Manage subscription"}
        </button>
      ) : (
        <div className="space-y-5 pt-2">
          <div>
            <h3 className="text-title font-semibold tracking-tight">
              {isEnterprise ? "Renew Enterprise Hunter" : `Subscribe to ${planName}`}
            </h3>
            <p className="mt-1 text-small text-muted">
              Pay locally with Uganda Mobile Money (MTN MoMo or Airtel Money) or by Visa / Mastercard in USD.
            </p>
          </div>

          {!isEnterprise && (
            <div className="flex flex-wrap gap-2">
              {(["LOCAL_SCOUT", "ENTERPRISE_HUNTER"] as PlanTier[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={!!momoPending}
                  onClick={() => { setChoice(p); setError(""); }}
                  className={chip(target === p)}
                >
                  {p === "LOCAL_SCOUT" ? "Local Scout" : "Enterprise Hunter"}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={momoExceedsLimit}
              onClick={() => { if (!momoExceedsLimit) { setMethod("mobile_money"); setError(""); } }}
              className={`flex items-start gap-3 rounded-tile p-4 text-left ${momoExceedsLimit ? "cursor-not-allowed bg-fill opacity-60" : effectiveMethod === "mobile_money" ? "bg-white shadow-[0_0_0_2px_#18181b]" : "bg-white shadow-control hover:bg-canvas"}`}
            >
              <Smartphone className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="text-body font-medium">Mobile Money (Uganda)</p>
                <p className="mt-0.5 text-small text-muted">
                  {momoExceedsLimit
                    ? `Mobile money stops at ${formatUgx(maxMomoUgx)} per payment. Pay by card.`
                    : `MTN or Airtel, ${priceLabel} for 30 days`}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => { setMethod("card"); setError(""); }}
              className={`flex items-start gap-3 rounded-tile p-4 text-left ${effectiveMethod === "card" ? "bg-white shadow-[0_0_0_2px_#18181b]" : "bg-white shadow-control hover:bg-canvas"}`}
            >
              <CreditCard className="mt-0.5 h-4 w-4 shrink-0" />
              <div>
                <p className="text-body font-medium">Card (USD)</p>
                <p className="mt-0.5 text-small text-muted">Visa or Mastercard through Bachs, {priceUsd} a month</p>
              </div>
            </button>
          </div>

          {effectiveMethod === "mobile_money" ? (
            momoPending ? (
              <div role="status" className="space-y-3 rounded-tile bg-ink p-4 text-white">
                <div className="flex items-start gap-2.5">
                  <Loader2 className="mt-0.5 h-4 w-4 shrink-0 animate-spin" />
                  <div className="text-small">
                    <p className="font-normal">Waiting for Mobile Money PIN approval</p>
                    <p className="text-meta mt-1">{momoMessage}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={handleCheckStatusNow}
                    className="rounded-control bg-white px-4 py-2 text-small font-medium text-ink"
                  >
                    Check status now
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMomoPending(null); setMomoMessage(""); }}
                    className="text-small font-normal text-white underline underline-offset-4"
                  >
                    Use another number
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <Field label="Uganda Mobile Money number (MTN or Airtel)">
                  <div className="flex items-center gap-2">
                    <Input
                      type="tel"
                      value={phone}
                      onChange={setPhone}
                      placeholder="0772 123 456 or +256701123456"
                    />
                    {detectedNetwork && (
                      <span className="shrink-0 rounded-full bg-fill px-3 py-1.5 text-small font-medium">
                        {detectedNetwork}
                      </span>
                    )}
                  </div>
                </Field>
                <button
                  type="button"
                  onClick={handleMobileMoneyPay}
                  disabled={loading || !phone.trim()}
                  className={PRIMARY}
                >
                  {loading
                    ? "Sending prompt..."
                    : isEnterprise
                      ? `Add 30 days for ${priceLabel}`
                      : `Pay ${priceLabel} with Mobile Money`}
                </button>
                <p className="text-meta text-muted">
                  Powered by MarzPay. You will receive a USSD PIN prompt on your phone to approve the 30-day subscription.
                </p>
              </div>
            )
          ) : (
            <div className="space-y-3">
              <button
                type="button"
                onClick={handleUpgrade}
                disabled={loading}
                className={PRIMARY}
              >
                {loading ? "Redirecting..." : `Continue to card checkout (${priceUsd}/mo)`}
              </button>
              <p className="text-meta text-muted">
                Recurring monthly card billing in USD powered by Bachs. Cancel anytime from the billing portal.
              </p>
            </div>
          )}
        </div>
      )}
      {error && <p role="alert" className="text-small font-normal text-urgent">{error}</p>}
    </div>
  );
}

function SettingsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const rawTab = searchParams.get("tab") as Tab | null;
  const tab: Tab = rawTab && VALID_TABS.includes(rawTab) ? rawTab : "profile";

  const selectTab = (next: Tab) => {
    const params = new URLSearchParams(searchParams.toString());
    if (next === "profile") params.delete("tab");
    else params.set("tab", next);
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

  const CONTENT: Record<Tab, React.ReactNode> = {
    profile: <ProfileTab />, workspace: <WorkspaceTab />, team: <TeamTab />,
    notifications: <NotificationsTab />, billing: <BillingTab />,
  };

  return (
    <div>
      <div className={`${PAGE} animate-panel-in`}>
        <div className="mb-4 px-2">
          <h1 className="text-page font-semibold tracking-tight">Settings</h1>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row">
          <nav className="flex flex-row gap-2 overflow-x-auto sm:w-48 sm:shrink-0 sm:flex-col sm:gap-1" aria-label="Settings sections">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button key={key} type="button" aria-current={tab === key ? "page" : undefined} onClick={() => selectTab(key)}
                className={`flex h-9 items-center gap-2.5 whitespace-nowrap rounded-control px-4 text-left text-body font-normal sm:w-full ${tab === key ? "bg-white font-medium text-ink shadow-control" : "text-muted hover:bg-white hover:text-ink"}`}>
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                {label}
              </button>
            ))}
          </nav>
          <div className={`${PANEL} min-w-0 flex-1`}>{CONTENT[tab]}</div>
        </div>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense fallback={null}>
      <SettingsContent />
    </Suspense>
  );
}
