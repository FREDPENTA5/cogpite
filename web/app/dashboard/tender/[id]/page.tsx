"use client";

import { TenderDetail } from "@/components/dashboard/TenderDetail";

export default function TenderByIdPage({ params }: { params: { id: string } }) {
  return <TenderDetail id={params.id} />;
}
