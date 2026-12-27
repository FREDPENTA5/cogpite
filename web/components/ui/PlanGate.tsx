"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, type PlanTier } from "@/lib/api";

interface PlanGateProps {
  feature: string;
  requiredPlan: PlanTier;
  children: React.ReactNode;
}

export function PlanGate({ feature, requiredPlan, children }: PlanGateProps) {
  const router = useRouter();
  const [plan, setPlan] = useState<PlanTier | null>(null);

  useEffect(() => {
    api.getWorkspace().then((w) => setPlan(w.plan));
  }, []);

  if (plan === null) return null;

  const hasAccess =
    plan === "ENTERPRISE_HUNTER" || requiredPlan === "LOCAL_SCOUT";

  if (hasAccess) return <>{children}</>;

  return (
    <div className="flex flex-wrap items-center gap-4 rounded-[28px] bg-ink p-5 text-white">
      <div className="min-w-0 flex-1">
        <p className="text-base font-bold">{feature} needs Enterprise Hunter</p>
        <p className="mt-0.5 text-sm text-onink">It includes unlimited alerts, seats and API access.</p>
      </div>
      <button type="button" onClick={() => router.push("/dashboard/settings?tab=billing")} className="h-11 rounded-2xl bg-white px-5 text-[15px] font-bold text-ink">
        See plans
      </button>
    </div>
  );
}
