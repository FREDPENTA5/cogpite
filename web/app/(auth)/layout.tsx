import React from "react";

// Each auth page renders its own full-screen shell (components/auth/AuthShell).
export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
