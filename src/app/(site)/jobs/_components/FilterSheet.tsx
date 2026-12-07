"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Mobile filter bottom sheet. A native <details> does the opening and closing (works without JavaScript; the summary's
 * full-screen scrim closes it on tap). This island adds Escape to close, focus into the sheet on open, and focus back
 * to the "Filters" button on close.
 */
export function FilterSheet({ label, count, children }: { label: string; count: number; children: ReactNode }) {
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const summary = el.querySelector("summary");
    const onToggle = () => {
      document.documentElement.classList.toggle("jobs-sheet-open", el.open);
      if (el.open) el.querySelector<HTMLElement>(".jobs-sheet-head h2")?.focus();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && el.open) {
        el.open = false;
        summary?.focus();
      }
    };
    el.addEventListener("toggle", onToggle);
    document.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("toggle", onToggle);
      document.removeEventListener("keydown", onKey);
      document.documentElement.classList.remove("jobs-sheet-open");
    };
  }, []);
  return (
    <details ref={ref} className="jobs-sheet">
      <summary className="btn btn-secondary jobs-sheet-trigger">
        <span>{label}</span>
        {count > 0 && <span className="jobs-sheet-count num">{count}</span>}
      </summary>
      <div className="jobs-sheet-panel" role="group" aria-label="Filter roles">
        <div className="jobs-sheet-head">
          <h2 className="h4" tabIndex={-1}>
            Filter roles
          </h2>
          <button
            type="button"
            className="btn btn-ghost jobs-sheet-close"
            onClick={() => {
              if (ref.current) ref.current.open = false;
              ref.current?.querySelector("summary")?.focus();
            }}
          >
            <span>Close</span>
          </button>
        </div>
        {children}
      </div>
    </details>
  );
}
