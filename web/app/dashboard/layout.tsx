"use client";

import { Suspense } from "react";
import { Sidebar } from "@/components/Sidebar";
import { TopBar } from "@/components/TopBar";
import { ToastProvider } from "@/components/ui/Toast";
import { WelcomeCard } from "@/components/WelcomeCard";
import { productFont } from "@/app/fonts/product";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ToastProvider>
      <div className={`app product ${productFont.variable}`}>
        <Suspense fallback={null}>
          <Sidebar />
        </Suspense>
        <main className="main">
          <TopBar />
          <WelcomeCard />
          {children}
        </main>
      </div>
    </ToastProvider>
  );
}
