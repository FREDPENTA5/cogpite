"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { clearSession } from "@/lib/auth";
import { 
  Activity, Bookmark, FileText, Bell, 
  Settings, CreditCard, Tag, LogOut, Menu, X
} from "lucide-react";

const NAV_ITEMS = [
  { label: "Feed", href: "/dashboard", icon: <FileText size={18} /> },
  { label: "Saved RFPs", href: "/dashboard/saved", icon: <Bookmark size={18} /> },
  { label: "Analytics", href: "/dashboard/analytics", icon: <Activity size={18} /> },
  { label: "Alerts", href: "/dashboard/alerts", icon: <Bell size={18} /> },
  { label: "Categories", href: "/dashboard/categories", icon: <Tag size={18} /> },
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

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    const onBilling = pathname === "/dashboard/settings" && searchParams.get("tab") === "billing";
    if (href === "/dashboard/settings?tab=billing") return onBilling;
    if (href === "/dashboard/settings") return pathname === href && !onBilling; // Billing has its own item
    return pathname.startsWith(href);
  };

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
        <div className="logo" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <img src="/cogpite-icon.png" alt="" style={{ height: 22, width: 22 }} />
          <span style={{ fontSize: 16, fontWeight: 600, letterSpacing: '-0.02em' }}>Cogpite</span>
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
            style={{ width: '100%', textAlign: 'left', border: 'none', background: 'none', cursor: 'pointer' }}
            onClick={async () => {
              // Revoke the session on the server first, then drop the local cookie either way.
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
