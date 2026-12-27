import React from "react";
import { AuthAside } from "@/components/auth/AuthAside";

// The form column comes from each page (components/auth/AuthShell). The panel on the right
// is rendered here, on the server, so the awards data it reads never ships to the browser.
// Days left on the open tenders must not freeze at build time.
export const revalidate = 3600;

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-white text-slate-900 dark:bg-[#0b0f0d] dark:text-slate-100">
      {children}
      <AuthAside />
    </div>
  );
}
