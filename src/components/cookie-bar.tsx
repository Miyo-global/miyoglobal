"use client";

import Link from "next/link";
import { COOKIE_NOTE } from "@/content/site";
import { useState, useSyncExternalStore } from "react";

const KEY = "miyo-consent";

function read() {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return true;
  }
}

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  return () => window.removeEventListener("storage", cb);
}

export function CookieBar() {
  const consented = useSyncExternalStore(subscribe, read, () => true);
  const [dismissed, setDismissed] = useState(false);
  return (
    <div
      hidden={consented || dismissed}
      role="dialog"
      aria-label="Cookie notice"
      className="fixed bottom-4 inset-x-4 sm:left-auto sm:right-6 sm:bottom-6 z-50 max-w-md flex items-start gap-4 p-4 rounded-lg bg-surface border border-outline-variant shadow-lg"
    >
      <p className="font-body text-body-sm text-on-surface-variant">
        {COOKIE_NOTE} See our{" "}
        <Link href="/privacy-policy" className="text-on-surface underline underline-offset-2">
          Privacy &amp; Cookie Policy
        </Link>
        .
      </p>
      <button
        className="shrink-0 px-4 py-2 rounded-DEFAULT bg-accent text-on-accent font-label text-label-md hover:opacity-90"
        type="button"
        onClick={() => {
          setDismissed(true);
          try {
            localStorage.setItem(KEY, "1");
          } catch {
            return;
          }
        }}
      >
        Got it
      </button>
    </div>
  );
}
