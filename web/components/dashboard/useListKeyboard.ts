"use client";

import { useEffect } from "react";

/**
 * Keyboard triage for tender lists:
 * - ArrowDown / j: next tender (auto-scrolls into view)
 * - ArrowUp / k: previous tender (auto-scrolls into view)
 * - Enter: open the focused tender's full brief
 * - s: quick-save / unsave the focused tender (when unlocked)
 */
export function useListKeyboard<T extends { id: string; locked?: boolean }>({
  items,
  selectedId,
  onSelect,
  onOpen,
  onSave,
  enabled = true,
}: {
  items: T[];
  selectedId?: string;
  onSelect: (id: string) => void;
  onOpen: (item: T) => void;
  onSave?: (item: T) => void;
  enabled?: boolean;
}) {
  useEffect(() => {
    if (!enabled || items.length === 0) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (document.activeElement?.tagName ?? "").toUpperCase();
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (document.activeElement as HTMLElement | null)?.isContentEditable) {
        return;
      }

      const idx = Math.max(0, items.findIndex((i) => i.id === selectedId));

      if (e.key === "ArrowDown" || e.key === "j") {
        e.preventDefault();
        const next = items[Math.min(items.length - 1, idx + 1)];
        if (next) {
          onSelect(next.id);
          document.querySelector(`[data-tender-id="${next.id}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      } else if (e.key === "ArrowUp" || e.key === "k") {
        e.preventDefault();
        const prev = items[Math.max(0, idx - 1)];
        if (prev) {
          onSelect(prev.id);
          document.querySelector(`[data-tender-id="${prev.id}"]`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
        }
      } else if (e.key === "Enter") {
        const current = items[idx];
        if (current) {
          e.preventDefault();
          onOpen(current);
        }
      } else if (e.key === "s" && onSave) {
        const current = items[idx];
        if (current && !current.locked) {
          e.preventDefault();
          onSave(current);
        }
      }
    };

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [items, selectedId, onSelect, onOpen, onSave, enabled]);
}
