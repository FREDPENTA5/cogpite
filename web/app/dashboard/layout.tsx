"use client";

import { Suspense } from "react";
import { Sidebar } from "@/components/Sidebar";
import { ToastProvider } from "@/components/ui/Toast";
import { WelcomeCard } from "@/components/WelcomeCard";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ToastProvider>
      <div className="app">
        <Suspense fallback={null}>
          <Sidebar />
        </Suspense>
        <main className="main">
          <WelcomeCard />
          {children}
        </main>
      </div>
    </ToastProvider>
  );
}
