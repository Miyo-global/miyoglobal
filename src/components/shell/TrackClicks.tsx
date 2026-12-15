"use client";

import { useEffect } from "react";
import { track, type EventName } from "@/lib/analytics";

/** Sends data-event="..." clicks and form submits to the dataLayer (no-op on staging, where GTM is not loaded). */
export function TrackClicks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("a[data-event], button[data-event]");
      if (el?.dataset.event) track(el.dataset.event as EventName);
    };
    const onSubmit = (e: SubmitEvent) => {
      const ev = (e.target as HTMLElement).dataset?.event;
      if (ev) track(ev as EventName);
    };
    document.addEventListener("click", onClick);
    document.addEventListener("submit", onSubmit);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("submit", onSubmit);
    };
  }, []);
  return null;
}
