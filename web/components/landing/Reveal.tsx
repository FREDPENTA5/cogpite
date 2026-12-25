"use client";

import React, { useEffect, useRef, useState } from "react";

/** Fades content up once, the first time it scrolls into view. Server HTML stays visible without JS. */
export default function Reveal({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"static" | "waiting" | "shown">("static");

  useEffect(() => {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (el.getBoundingClientRect().top < window.innerHeight * 0.9) return;
    setState("waiting");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setState("shown");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const motion = state === "waiting" ? "reveal-waiting" : state === "shown" ? "reveal-shown" : "";
  return (
    <div ref={ref} className={`${motion} ${className}`} style={state === "shown" ? { transitionDelay: `${delay}ms` } : undefined}>
      {children}
    </div>
  );
}
