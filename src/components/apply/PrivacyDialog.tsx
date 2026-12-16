"use client";

import { useRef } from "react";
import { Icon } from "@/components/ui/Icon";

/** "Privacy Policy" link that opens the policy in a dialog on the same page. The full page stays one click away. */
export function PrivacyDialog({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const close = () => ref.current?.close();

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          ref.current?.showModal();
          document.documentElement.classList.add("overflow-hidden");
        }}
        className="font-semibold text-primary underline underline-offset-4 hover:no-underline"
      >
        Privacy Policy
      </button>
      <dialog
        ref={ref}
        aria-labelledby="privacy-dialog-title"
        onClose={() => document.documentElement.classList.remove("overflow-hidden")}
        onClick={(e) => e.target === ref.current && close()}
        className="m-auto w-[min(760px,calc(100%-2rem))] h-[min(88vh,860px)] max-w-none max-h-none p-0 rounded-lg bg-surface text-on-surface border border-outline-variant shadow-xl backdrop:bg-primary/50 open:flex flex-col overflow-hidden"
      >
        <div className="flex items-center justify-between gap-4 px-6 py-3 border-b border-outline-variant">
          <h2 id="privacy-dialog-title" className="font-headline text-title-lg text-on-surface">
            Privacy &amp; Cookie Policy
          </h2>
          <button type="button" onClick={close} aria-label="Close the policy" autoFocus className="inline-flex items-center justify-center size-11 rounded-DEFAULT text-on-surface-variant hover:text-on-surface hover:bg-surface-container">
            <Icon name="close" className="size-6" />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5 flex flex-col gap-5 font-body text-body-sm text-on-surface-variant [&_a]:text-on-surface [&_a]:underline [&_a]:underline-offset-2">
          {children}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-3 border-t border-outline-variant">
          <a href="/privacy-policy" target="_blank" rel="noopener" className="inline-flex items-center gap-2 py-2 font-label text-label-md text-primary underline underline-offset-4 hover:no-underline">
            <Icon name="open_in_new" className="size-5" />
            Open the full page
          </a>
          <button type="button" onClick={close} className="inline-flex items-center justify-center px-5 py-2.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90">
            Close
          </button>
        </div>
      </dialog>
    </>
  );
}
