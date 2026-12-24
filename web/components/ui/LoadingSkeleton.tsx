import React from "react";

interface LoadingSkeletonProps {
  variant: "card" | "stat" | "text";
  className?: string;
}

export function LoadingSkeleton({ variant, className = "" }: LoadingSkeletonProps) {
  if (variant === "card") {
    return (
      <div className={`skeleton-card ${className}`} aria-hidden="true">
        <div className="cogpite-shimmer" style={{ height: 18, width: "62%", borderRadius: 6, marginBottom: 12 }} />
        <div className="cogpite-shimmer" style={{ height: 13, width: "92%", borderRadius: 5, marginBottom: 8 }} />
        <div className="cogpite-shimmer" style={{ height: 13, width: "74%", borderRadius: 5, marginBottom: 16 }} />
        <div style={{ display: "flex", gap: 8 }}>
          <div className="cogpite-shimmer" style={{ height: 22, width: 68, borderRadius: 999 }} />
          <div className="cogpite-shimmer" style={{ height: 22, width: 84, borderRadius: 999 }} />
        </div>
      </div>
    );
  }

  if (variant === "stat") {
    return (
      <div className={`stat-card ${className}`} aria-hidden="true">
        <div className="cogpite-shimmer" style={{ height: 11, width: 76, borderRadius: 4, marginBottom: 10 }} />
        <div className="cogpite-shimmer" style={{ height: 26, width: 52, borderRadius: 6 }} />
      </div>
    );
  }

  return <div className={`cogpite-shimmer ${className}`} style={{ height: 14, width: "100%", borderRadius: 5 }} />;
}

export function TextSkeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className="space-y-3" aria-hidden="true">
      {Array.from({ length: lines }).map((_, i) => (
        <div
          key={i}
          className="cogpite-shimmer"
          style={{
            height: 14,
            width: i === lines - 1 ? "68%" : "100%",
            borderRadius: 5,
          }}
        />
      ))}
    </div>
  );
}
