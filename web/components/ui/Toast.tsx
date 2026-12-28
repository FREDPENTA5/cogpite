"use client";

import React, { createContext, useCallback, useContext, useRef, useState } from "react";

type ToastType = "success" | "error" | "info";

interface Toast {
  id: string;
  message: string;
  type: ToastType;
  exiting?: boolean;
}

interface ToastContextValue {
  toast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue>({ toast: () => {} });

export function useToast() {
  return useContext(ToastContext);
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const remove = useCallback((id: string) => {
    // Mark as exiting first for animation
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, exiting: true } : t)));
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 200);
  }, []);

  const toast = useCallback(
    (message: string, type: ToastType = "success") => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, message, type }]);
      const timer = setTimeout(() => remove(id), 2800);
      timers.current.set(id, timer);
    },
    [remove]
  );

  const tone: Record<ToastType, string> = {
    success: "bg-brand text-white",
    error: "bg-urgent text-white",
    info: "bg-ink text-white",
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-[calc(84px+env(safe-area-inset-bottom))] right-4 z-[110] flex max-w-sm flex-col gap-2 md:bottom-5"
        >
          {toasts.map((t) => (
            <button
              key={t.id}
              type="button"
              role="status"
              className={`animate-panel-in rounded-control px-4 py-3 text-left text-body font-medium shadow-pop transition-opacity duration-200 ${tone[t.type]} ${t.exiting ? "opacity-0" : "opacity-100"}`}
              onClick={() => remove(t.id)}
            >
              {t.message}
            </button>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}
