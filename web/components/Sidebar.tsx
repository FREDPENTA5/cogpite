"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api, type Workspace } from "@/lib/api";
import { clearSession, getToken } from "@/lib/auth";
import {
  Activity, FileText, Bell, Sun, Columns3,
  Settings, CreditCard, LogOut, Menu, X
} from "lucide-react";

const NAV_ITEMS = [
  { label: "Today", href: "/dashboard", icon: <Sun size={18} /> },
  { label: "Pipeline", href: "/dashboard/pipeline", icon: <Columns3 size={18} /> },
  { label: "All tenders", href: "/dashboard/all", icon: <FileText size={18} /> },
  { label: "Alerts", href: "/dashboard/alerts", icon: <Bell size={18} /> },
  { label: "Insights", href: "/dashboard/analytics", icon: <Activity size={18} /> },
];

const BOTTOM_NAV_ITEMS = [
  { label: "Settings", href: "/dashboard/settings", icon: <Settings size={18} /> },
  { label: "Billing", href: "/dashboard/settings?tab=billing", icon: <CreditCard size={18} /> },
];

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const searchParams = useSearchParams();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [workspace, setWorkspace] = useState<Workspace | null>(null);

  useEffect(() => {
    // Re-sync session cookie from localStorage backup when returning to tab or switching desktop/mobile view.
    const sync = () => { getToken(); };
    sync();
    window.addEventListener("pageshow", sync);
    document.addEventListener("visibilitychange", sync);
    api.getWorkspace().then(setWorkspace).catch(() => {});
    return () => {
      window.removeEventListener("pageshow", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    const onBilling = pathname === "/dashboard/settings" && searchParams.get("tab") === "billing";
    if (href === "/dashboard/settings?tab=billing") return onBilling;
    if (href === "/dashboard/settings") return pathname === href && !onBilling;
    return pathname.startsWith(href);
  };

  const wsName = workspace?.name || "Cogpite";
  const wsInitial = wsName.trim().charAt(0).toUpperCase() || "C";
  const planLabel = workspace?.locked ? "Free plan" : workspace?.plan === "ENTERPRISE_HUNTER" ? "Enterprise Hunter" : "Local Scout";

  return (
    <>
      {/* Mobile menu button */}
      <button
        className="mobile-menu-btn"
        onClick={() => setSidebarOpen(!sidebarOpen)}
        aria-label="Toggle menu"
      >
        {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Mobile overlay */}
      <div
        className={`sidebar-overlay ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? "open" : ""}`}>
        <div className="logo" style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: 16 }}>
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: "var(--gray-900)",
              color: "#fff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 13,
              fontWeight: 600,
              flexShrink: 0,
            }}
          >
            {wsInitial}
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 600, letterSpacing: "-0.015em", color: "var(--gray-900)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
              {wsName}
            </div>
            <div style={{ fontSize: 11, color: "var(--gray-500)", lineHeight: 1.2 }}>
              {planLabel}
            </div>
          </div>
        </div>

        <nav className="nav" style={{ flex: 1 }}>
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-item ${isActive(item.href) ? "active" : ""}`}
              onClick={() => setSidebarOpen(false)}
            >
              {item.icon}
              {item.label}
            </Link>
          ))}
        </nav>

        <nav className="nav" style={{ borderTop: "1px solid var(--gray-200)", paddingTop: "var(--space-4)" }}>
          {BOTTOM_NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`nav-item ${isActive(item.href) ? "active" : ""}`}
              onClick={() => setSidebarOpen(false)}
            >
              {item.icon}
              {item.label}
            </Link>
          ))}

          <button
            className="nav-item"
            style={{ width: "100%", textAlign: "left", border: "none", background: "none", cursor: "pointer" }}
            onClick={async () => {
              // Revoke the session on the server first, then drop local session state either way.
              try { await api.logout(); } catch { /* already signed out or offline */ }
              clearSession();
              router.push("/login");
            }}
          >
            <LogOut size={18} />
            Sign out
          </button>
        </nav>
      </aside>
    </>
  );
}
