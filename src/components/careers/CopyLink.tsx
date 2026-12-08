"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";

export function CopyLink({ jobRef }: { jobRef: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={() => navigator.clipboard?.writeText(window.location.href.split("#")[0]).then(() => setCopied(true), () => {})}
      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-DEFAULT text-on-surface-variant font-label text-label-md hover:bg-surface-container-low"
    >
      <Icon name="share" className="size-[18px]" />
      <span aria-live="polite">{copied ? `Job link copied (${jobRef})` : "Copy job link"}</span>
    </button>
  );
}
