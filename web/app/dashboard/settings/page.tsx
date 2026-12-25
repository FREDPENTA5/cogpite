"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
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

type Tab = "profile" | "workspace" | "team" | "notifications" | "billing";

const TABS: { key: Tab; label: string; icon: React.ElementType }[] = [
  { key: "profile",       label: "Profile",       icon: User },
  { key: "workspace",     label: "Workspace",     icon: Building2 },
  { key: "team",          label: "Team",          icon: Users },
  { key: "notifications", label: "Notifications", icon: Bell },
  { key: "billing",       label: "Billing",       icon: CreditCard },
];

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function Input({ value, onChange, placeholder, type = "text", disabled = false }: {
  value: string; onChange?: (v: string) => void; placeholder?: string; type?: string; disabled?: boolean;
}) {
  return (
    <input type={type} value={value} onChange={(e) => onChange?.(e.target.value)} placeholder={placeholder} disabled={disabled}
      className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-indigo-500" />
  );
}

function SaveButton({ onClick, saving, saved }: { onClick: () => void; saving: boolean; saved: boolean }) {
  return (
    <button onClick={onClick} disabled={saving}
      className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors">
      {saved ? <><Check className="h-3.5 w-3.5" /> Saved</> : saving ? "Saving..." : "Save changes"}
    </button>
  );
}

function ProfileTab() {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [name, setName] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [pwError, setPwError] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  useEffect(() => { api.getProfile().then((p) => { setProfile(p); setName(p.name ?? ""); }); }, []);

  const handleSave = async () => {
    setSaving(true);
    await api.updateProfile({ name });
    setSaving(false); setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handlePasswordChange = async () => {
    setPwError("");
    if (newPw !== confirmPw) { setPwError("Passwords do not match"); return; }
    if (newPw.length < 8) { setPwError("Password must be at least 8 characters"); return; }
    setPwSaving(true);
    try {
      await api.changePassword({ current_password: currentPw, new_password: newPw });
      setCurrentPw(""); setNewPw(""); setConfirmPw("");
    } catch (err) { setPwError(err instanceof Error ? err.message : "Could not update your password"); }
    finally { setPwSaving(false); }
  };

  if (!profile) return <div className="h-32 animate-pulse bg-slate-100 dark:bg-slate-800 rounded-xl" />;

  return (
    <div className="space-y-8">
      <div className="space-y-4 max-w-md">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Personal information</h2>
        <Field label="Full name"><Input value={name} onChange={setName} placeholder="Your name" /></Field>
        <Field label="Email"><Input value={profile.email} disabled /></Field>
        <SaveButton onClick={handleSave} saving={saving} saved={saved} />
      </div>

      <div className="h-px bg-slate-100 dark:bg-slate-800 max-w-md" />

      <div className="space-y-4 max-w-md">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Change password</h2>
        <Field label="Current password"><Input type="password" value={currentPw} onChange={setCurrentPw} /></Field>
        <Field label="New password"><Input type="password" value={newPw} onChange={setNewPw} /></Field>
        <Field label="Confirm new password"><Input type="password" value={confirmPw} onChange={setConfirmPw} /></Field>
        {pwError && <p className="text-xs text-red-600 dark:text-red-400">{pwError}</p>}
        <button onClick={handlePasswordChange} disabled={!currentPw || !newPw || pwSaving}
          className="px-4 py-2 text-sm font-medium text-white bg-slate-800 hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-50 rounded-lg transition-colors">
          {pwSaving ? "Updating..." : "Update password"}
        </button>
      </div>
    </div>
  );
}

function WorkspaceTab() {
  const [ws, setWs] = useState<Workspace | null>(null);
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => { api.getWorkspace().then((w) => { setWs(w); setName(w.name); setSlug(w.slug); }); }, []);

  const handleSave = async () => {
    setSaving(true);
    await api.updateWorkspace({ name, slug });
    setSaving(false); setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  if (!ws) return <div className="h-32 animate-pulse bg-slate-100 dark:bg-slate-800 rounded-xl" />;

  return (
    <div className="space-y-4 max-w-md">
      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Workspace settings</h2>
      <Field label="Workspace name"><Input value={name} onChange={setName} /></Field>
      <Field label="Slug (URL identifier)">
        <div className="flex items-center gap-2">
          <span className="text-sm text-slate-400 shrink-0">cogpite.com/</span>
          <Input value={slug} onChange={(v) => setSlug(v.toLowerCase().replace(/[^a-z0-9-]/g, "-"))} />
        </div>
      </Field>
      <Field label="Plan">
        <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${ws.plan === "ENTERPRISE_HUNTER" ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
          {ws.plan === "ENTERPRISE_HUNTER" ? "Enterprise Hunter" : "Local Scout"}
        </span>
      </Field>
      <SaveButton onClick={handleSave} saving={saving} saved={saved} />
    </div>
  );
}

function TeamTab() {
  const [members, setMembers] = useState<Member[]>([]);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<WorkspaceRole>("MEMBER");
  const [inviting, setInviting] = useState(false);
  const [error, setError] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [inviteNote, setInviteNote] = useState("");

  useEffect(() => {
    Promise.all([api.listMembers(), api.getProfile()]).then(([m, p]) => { setMembers(m); setProfile(p); });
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
      }
      setEmail(""); setRole("MEMBER");
    } catch (err) { setError(err instanceof Error ? err.message : "Failed to invite. Check the email address."); }
    finally { setInviting(false); }
  };

  const handleRemove = async (userId: string) => {
    if (!confirm("Remove this team member?")) return;
    try {
      await api.removeMember(userId);
      setMembers((prev) => prev.filter((m) => m.id !== userId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove this member.");
    }
  };

  const canManage = profile?.role === "OWNER" || profile?.role === "ADMIN";

  const ROLE_COLORS: Record<WorkspaceRole, string> = {
    OWNER: "bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    ADMIN: "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300",
    MEMBER: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300",
  };

  return (
    <div className="space-y-6 max-w-2xl">
      {canManage && <div className="space-y-3">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Invite team member</h2>
        <div className="flex gap-2">
          <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="colleague@company.com" type="email"
            className="flex-1 px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          <select value={role} onChange={(e) => setRole(e.target.value as WorkspaceRole)}
            className="px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500">
            <option value="MEMBER">Member</option>
            <option value="ADMIN">Admin</option>
          </select>
          <button onClick={handleInvite} disabled={!email || inviting}
            className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors">
            {inviting ? "Inviting..." : "Invite"}
          </button>
        </div>
        {error && <p className="text-xs text-red-600 dark:text-red-400">{error}</p>}
        {inviteNote && <p className="text-xs text-slate-600 dark:text-slate-400">{inviteNote}</p>}
        {inviteLink && (
          <input readOnly value={inviteLink} onFocus={(e) => e.currentTarget.select()}
            className="w-full px-3 py-2 text-xs font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200" />
        )}
      </div>}

      <div>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">Team members ({members.length})</h2>
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
          {members.map((member, i) => (
            <div key={member.id}
              className={`flex items-center gap-3 px-4 py-3 ${i < members.length - 1 ? "border-b border-slate-100 dark:border-slate-800" : ""}`}>
              <div className="h-8 w-8 rounded-full bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center text-xs font-bold text-indigo-700 dark:text-indigo-300 shrink-0">
                {(member.name ?? member.email)[0].toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{member.name ?? "—"}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">{member.email}</p>
              </div>
              <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${ROLE_COLORS[member.role]}`}>
                {member.role}
              </span>
              {canManage && profile?.id !== member.id && member.role !== "OWNER" && (
                <button onClick={() => handleRemove(member.id)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function NotificationsTab() {
  const [digest, setDigest] = useState<"off" | "daily" | "weekly">("daily");
  const [alertEmails, setAlertEmails] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await api.updateProfile({ notificationPrefs: { digest, alertEmails } });
    setSaving(false); setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-md">
      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Email preferences</h2>

      <div>
        <p className="text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">Email digest frequency</p>
        <div className="space-y-2">
          {([["off","Off"],["daily","Daily summary"],["weekly","Weekly summary"]] as const).map(([v, label]) => (
            <label key={v} className="flex items-center gap-2.5 cursor-pointer">
              <input type="radio" name="digest" checked={digest === v} onChange={() => setDigest(v)}
                className="border-slate-300 text-indigo-600 focus:ring-indigo-500" />
              <span className="text-sm text-slate-700 dark:text-slate-300">{label}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between py-3 border-t border-slate-100 dark:border-slate-800">
        <div>
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">Alert match emails</p>
          <p className="text-xs text-slate-500 dark:text-slate-400">Get emailed when an alert matches a new RFP</p>
        </div>
        <button onClick={() => setAlertEmails((v) => !v)}
          className={`relative inline-flex h-5 w-9 rounded-full transition-colors ${alertEmails ? "bg-indigo-600" : "bg-slate-200 dark:bg-slate-700"}`}>
          <span className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform mt-0.5 ${alertEmails ? "translate-x-4" : "translate-x-0.5"}`} />
        </button>
      </div>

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
  const priceLabel = priceUgx ? formatUgx(priceUgx) : "UGX ...";
  const priceUsd = target === "ENTERPRISE_HUNTER" ? "$499" : "$99";
  const planName = target === "ENTERPRISE_HUNTER" ? "Enterprise Hunter" : "Local Scout";
  const detectedNetwork = detectUgNetwork(phone);
  const formattedExpiry = ws?.planExpiresAt
    ? new Date(ws.planExpiresAt).toLocaleDateString("en-UG", { year: "numeric", month: "short", day: "numeric" })
    : null;

  const features = [
    { label: "RFP alerts", local: "3", enterprise: "Unlimited" },
    { label: "Team seats", local: "2", enterprise: "Unlimited" },
    { label: "Saved RFPs", local: "50", enterprise: "Unlimited" },
    { label: "API access", local: "✕", enterprise: "✓" },
    { label: "Priority support", local: "✕", enterprise: "✓" },
  ];

  return (
    <div className="space-y-6 max-w-2xl">
      {(returned === "success" || momoSuccess) && (
        <p role="status" className="text-sm rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300 px-3 py-2">
          {isEnterprise ? "You are on Enterprise Hunter. Thank you." : "Thanks. Your upgrade is being confirmed and can take a few seconds to show here."}
        </p>
      )}
      {returned === "canceled" && (
        <p role="status" className="text-sm rounded-lg border border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 px-3 py-2">
          Checkout was canceled. Your plan has not changed.
        </p>
      )}
      <div>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-1">Current plan</h2>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center px-3 py-1.5 rounded-full text-sm font-semibold ${isEnterprise ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"}`}>
            {isEnterprise ? "Enterprise Hunter" : ws?.paid ? "Local Scout" : "Local Scout (not paid)"}
          </span>
          {isEnterprise && formattedExpiry && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Active until {formattedExpiry} (Mobile Money)
            </span>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm border-collapse min-w-[500px]">
          <thead>
            <tr>
              <th className="text-left text-xs font-medium text-slate-500 dark:text-slate-400 pb-2 pr-4">Feature</th>
              <th className="text-center text-xs font-medium text-slate-500 dark:text-slate-400 pb-2 px-4">Local Scout</th>
              <th className="text-center text-xs font-medium text-indigo-600 dark:text-indigo-400 pb-2 px-4">Enterprise Hunter</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {features.map((f) => (
              <tr key={f.label}>
                <td className="py-2.5 pr-4 text-slate-700 dark:text-slate-300">{f.label}</td>
                <td className="py-2.5 px-4 text-center text-slate-500 dark:text-slate-400">{f.local}</td>
                <td className="py-2.5 px-4 text-center text-indigo-600 dark:text-indigo-400 font-medium">{f.enterprise}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {isEnterprise && !isMarzPayWorkspace ? (
        <button onClick={handlePortal} disabled={loading}
          className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 hover:border-slate-300 rounded-lg transition-colors">
          {loading ? "Redirecting..." : "Manage subscription"}
        </button>
      ) : (
        <div className="rounded-xl border border-slate-200 dark:border-slate-700 p-4 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              {isEnterprise ? "Renew Enterprise Hunter" : `Choose how to subscribe to ${planName}`}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Pay locally with Uganda Mobile Money (MTN MoMo or Airtel Money) or with a bank card in USD.
            </p>
          </div>

          {!isEnterprise && (
            <div className="flex flex-wrap gap-2">
              {(["LOCAL_SCOUT", "ENTERPRISE_HUNTER"] as PlanTier[]).map((p) => (
                <button key={p} type="button" disabled={!!momoPending} onClick={() => setChoice(p)}
                  className={`px-3 py-1.5 text-sm rounded-lg border ${target === p ? "border-indigo-600 text-indigo-700 dark:text-indigo-300" : "border-slate-200 dark:border-slate-700"}`}>
                  {p === "LOCAL_SCOUT" ? "Local Scout" : "Enterprise Hunter"}
                </button>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => { setMethod("mobile_money"); setError(""); }}
              className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-colors ${
                method === "mobile_money"
                  ? "border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/30"
                  : "border-slate-200 dark:border-slate-700 hover:border-slate-300"
              }`}
            >
              <Smartphone className={`h-4 w-4 mt-0.5 shrink-0 ${method === "mobile_money" ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400"}`} />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Mobile Money (Uganda)</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">MTN MoMo · Airtel Money · {priceLabel} / 30 days</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => { setMethod("card"); setError(""); }}
              className={`flex items-start gap-3 p-3 rounded-lg border text-left transition-colors ${
                method === "card"
                  ? "border-indigo-600 bg-indigo-50/60 dark:bg-indigo-950/30"
                  : "border-slate-200 dark:border-slate-700 hover:border-slate-300"
              }`}
            >
              <CreditCard className={`h-4 w-4 mt-0.5 shrink-0 ${method === "card" ? "text-indigo-600 dark:text-indigo-400" : "text-slate-400"}`} />
              <div>
                <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">Card (USD)</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">Visa · Mastercard via Bachs · {priceUsd}/mo</p>
              </div>
            </button>
          </div>

          {method === "mobile_money" ? (
            momoPending ? (
              <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/60 dark:bg-amber-950/30 p-4 space-y-3">
                <div className="flex items-start gap-2.5">
                  <Loader2 className="h-4 w-4 animate-spin text-amber-700 dark:text-amber-300 mt-0.5 shrink-0" />
                  <div className="text-sm text-amber-900 dark:text-amber-200">
                    <p className="font-semibold">Waiting for Mobile Money PIN approval</p>
                    <p className="text-xs mt-1">{momoMessage}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCheckStatusNow}
                    className="px-3 py-1.5 text-xs font-medium text-amber-900 dark:text-amber-100 bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 rounded-md hover:bg-amber-100/50 transition-colors"
                  >
                    Check status now
                  </button>
                  <button
                    type="button"
                    onClick={() => { setMomoPending(null); setMomoMessage(""); }}
                    className="text-xs text-slate-600 dark:text-slate-400 hover:underline"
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
                      <span className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold ${
                        detectedNetwork === "MTN MoMo"
                          ? "bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300"
                          : "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                      }`}>
                        {detectedNetwork}
                      </span>
                    )}
                  </div>
                </Field>
                <button
                  type="button"
                  onClick={handleMobileMoneyPay}
                  disabled={loading || !phone.trim()}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors"
                >
                  {loading
                    ? "Sending prompt..."
                    : isEnterprise
                      ? `Extend 30 days — ${priceLabel}`
                      : `Pay ${priceLabel} with Mobile Money`}
                </button>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Powered by MarzPay. You will receive a USSD PIN prompt on your phone to approve the 30-day subscription.
                </p>
              </div>
            )
          ) : (
            <div className="space-y-2">
              <button onClick={handleUpgrade} disabled={loading}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg transition-colors">
                {loading ? "Redirecting..." : "Upgrade with Card — $499/mo"}
              </button>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Recurring monthly card billing in USD powered by Bachs. Cancel anytime from the billing portal.
              </p>
            </div>
          )}
        </div>
      )}
      {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
    </div>
  );
}

function SettingsContent() {
  const searchParams = useSearchParams();
  const [tab, setTab] = useState<Tab>(() => {
    const t = searchParams.get("tab");
    return (t as Tab) || "profile";
  });
  const CONTENT: Record<Tab, React.ReactNode> = {
    profile: <ProfileTab />, workspace: <WorkspaceTab />, team: <TeamTab />,
    notifications: <NotificationsTab />, billing: <BillingTab />,
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto px-6 pt-16 pb-8 md:pt-8">
        <div className="mb-6">
          <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">Settings</h1>
        </div>
        <div className="flex flex-col sm:flex-row gap-4 sm:gap-8">
          <nav className="flex flex-row overflow-x-auto gap-2 border-b border-slate-200 pb-2 sm:flex-col sm:w-44 sm:shrink-0 sm:border-b-0 sm:pb-0 sm:space-y-0.5">
            {TABS.map(({ key, label, icon: Icon }) => (
              <button key={key} onClick={() => setTab(key)}
                className={`whitespace-nowrap sm:w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium text-left transition-colors ${tab === key ? "bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" : "text-slate-600 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-100 dark:hover:bg-slate-800"}`}>
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </button>
            ))}
          </nav>
          <div className="flex-1 min-w-0">{CONTENT[tab]}</div>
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
