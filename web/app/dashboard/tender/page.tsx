"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { TenderDetail } from "@/components/dashboard/TenderDetail";
import { Loading } from "@/components/dashboard/shared";

function TenderQueryPage() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id") ?? "";
  return <TenderDetail id={id} />;
}

export default function TenderPage() {
  return (
    <Suspense fallback={<Loading label="Opening tender" />}>
      <TenderQueryPage />
    </Suspense>
  );
}
