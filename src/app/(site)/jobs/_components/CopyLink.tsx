"use client";

import { useState } from "react";

/** Copies the canonical role URL. Falls back to a visible, selectable URL if the clipboard is unavailable. */
export function CopyLink({ url }: { url: string }) {
  const [state, setState] = useState<"idle" | "copied" | "failed">("idle");
  return (
    <div className="jobs-share">
      <button
        type="button"
        className="btn btn-ghost jobs-share-btn"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setState("copied");
          } catch {
            setState("failed");
          }
        }}
      >
        <span>Copy link to this role</span>
      </button>
      <p className="small muted jobs-share-status" role="status" aria-live="polite">
        {state === "copied" ? "Link copied." : state === "failed" ? url : ""}
      </p>
    </div>
  );
}
