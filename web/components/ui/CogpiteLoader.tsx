"use client";

import React from "react";

interface CogpiteLoaderProps {
  label?: string;
  sublabel?: string;
  fullScreen?: boolean;
  size?: "sm" | "md" | "lg";
}

export function CogpiteLoader({
  label,
  sublabel,
  fullScreen = false,
  size = "md",
}: CogpiteLoaderProps) {
  const dim = size === "sm" ? 28 : size === "lg" ? 48 : 38;
  const stroke = size === "sm" ? 2.5 : 2.75;

  const spinner = (
    <div
      className="cogpite-loader"
      role="status"
      aria-live="polite"
      aria-label={label || "Loading Cogpite"}
    >
      <div className="cogpite-loader-orbit" style={{ width: dim, height: dim }}>
        <svg
          width={dim}
          height={dim}
          viewBox="0 0 40 40"
          fill="none"
          aria-hidden="true"
          className="cogpite-loader-svg"
        >
          <circle
            cx="20"
            cy="20"
            r="16"
            stroke="currentColor"
            strokeWidth={stroke}
            className="cogpite-loader-track"
          />
          <circle
            cx="20"
            cy="20"
            r="16"
            stroke="currentColor"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray="34 68"
            className="cogpite-loader-arc"
          />
        </svg>
        <span className="cogpite-loader-core" aria-hidden="true" />
      </div>
      {label && (
        <div className="cogpite-loader-copy">
          <p className="cogpite-loader-label">{label}</p>
          {sublabel && <p className="cogpite-loader-sublabel">{sublabel}</p>}
        </div>
      )}
    </div>
  );

  if (fullScreen) {
    return <div className="cogpite-loader-screen">{spinner}</div>;
  }

  return spinner;
}
