"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";

export const POLICY_PDF = "/documents/MIYO_Global_Referral_Policy_2026.pdf";
const OPEN_EVENT = "miyo:open-referral-policy";

/** Any button on the page can open the policy dialog; the dialog itself is rendered once by <PolicyModal />. */
export function PolicyButton({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button type="button" className={className} aria-haspopup="dialog" onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}>
      {children}
    </button>
  );
}

export function PolicyModal() {
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  // The PDF only loads the first time the dialog opens.
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const open = () => {
      const d = ref.current;
      if (!d || d.open) return;
      lastFocus.current = document.activeElement as HTMLElement | null;
      setLoaded(true);
      d.showModal();
      document.documentElement.classList.add("overflow-hidden");
      closeRef.current?.focus();
    };
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  const onClose = () => {
    document.documentElement.classList.remove("overflow-hidden");
    lastFocus.current?.focus?.();
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="policy-title"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      className="m-auto w-[min(1020px,calc(100%-2rem))] h-[min(92vh,900px)] max-w-none max-h-none p-0 rounded-lg bg-surface text-on-surface border border-outline-variant shadow-xl backdrop:bg-primary/50 open:flex flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between gap-4 px-6 py-3 border-b border-outline-variant">
        <h2 id="policy-title" className="font-headline text-title-lg text-on-surface">
          Referral Policy 2026
        </h2>
        <button
          ref={closeRef}
          type="button"
          onClick={() => ref.current?.close()}
          aria-label="Close the policy"
          className="inline-flex items-center justify-center size-11 rounded-DEFAULT text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
        >
          <Icon name="close" className="size-6" />
        </button>
      </div>
      {loaded ? (
        <iframe src={`${POLICY_PDF}#navpanes=0&toolbar=0&view=FitH`} title="MIYO Global Referral Policy 2026 (PDF)" className="flex-1 min-h-0 w-full border-0 bg-surface-container" />
      ) : (
        <div className="flex-1 bg-surface-container" />
      )}
      <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-3 border-t border-outline-variant">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-label text-label-md">
          <a href={POLICY_PDF} download className="inline-flex items-center gap-2 py-2 text-primary underline underline-offset-4 hover:no-underline">
            <Icon name="download" className="size-5" />
            Download the PDF
          </a>
          <a href={POLICY_PDF} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 py-2 text-primary underline underline-offset-4 hover:no-underline">
            <Icon name="open_in_new" className="size-5" />
            Open in new tab
          </a>
        </div>
        <button type="button" onClick={() => ref.current?.close()} className="inline-flex items-center justify-center px-5 py-2.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90">
          Close
        </button>
      </div>
    </dialog>
  );
}
