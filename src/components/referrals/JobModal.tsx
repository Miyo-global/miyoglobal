"use client";

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { SampleBadge } from "./SampleBadge";
import type { Role } from "./types";

export function shareUrl(ref: string, hash = "referral-form") {
  const url = new URL(window.location.href);
  url.search = "";
  url.hash = "";
  url.searchParams.set("job", ref);
  return `${url.toString()}#${hash}`;
}

/** Wording for the two pages that use this dialog: referrals (default) and apply. */
const COPY = {
  refer: {
    hash: "referral-form",
    sample: "This is a sample role shown for illustration. It is not an open mandate and cannot be referred.",
    selected: "Selected for your referral. Close this and continue the form.",
    pick: "Pick this role to refer a candidate for it.",
    action: "Continue the referral",
  },
  apply: {
    hash: "apply-form",
    sample: "This is a sample role shown for illustration. It is not an open position and cannot receive applications.",
    selected: "Selected for your application. Close this and continue the form.",
    pick: "Pick this role to apply for it.",
    action: "Apply for this role",
  },
} as const;

async function copy(text: string) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {}
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.className = "fixed opacity-0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}

const ShareIcon = () => <Icon name="share" className="size-4" />;

type Props = {
  role: Role | null;
  selected: boolean;
  onClose: () => void;
  /** Close the dialog and move focus to the form. */
  onRefer: () => void;
  mode?: keyof typeof COPY;
};

/** Full job description for one role, in a native <dialog> (focus is trapped by the browser; Esc closes it). */
export function JobModal({ role, selected, onClose, onRefer, mode = "refer" }: Props) {
  const copyText = COPY[mode];
  const ref = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const referring = useRef(false);
  const [share, setShare] = useState<{ label: string; link?: string }>({ label: "Share this position" });
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => {
    const d = ref.current;
    if (!d || !role) return;
    setShare({ label: "Share this position" });
    if (!d.open) {
      lastFocus.current = document.activeElement as HTMLElement | null;
      d.showModal();
      document.documentElement.classList.add("overflow-hidden");
    }
    closeRef.current?.focus();
  }, [role]);

  useEffect(() => () => clearTimeout(timer.current), []);

  const handleClose = () => {
    document.documentElement.classList.remove("overflow-hidden");
    clearTimeout(timer.current);
    if (referring.current) {
      referring.current = false;
      onRefer();
    } else {
      lastFocus.current?.focus?.();
    }
    onClose();
  };

  const onShare = async () => {
    if (!role) return;
    const url = shareUrl(role.ref, copyText.hash);
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: `MIYO Global: ${role.title}`, text: `Open position at MIYO Global: ${role.title} (${role.location})`, url });
        return;
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return;
      }
    }
    clearTimeout(timer.current);
    if (await copy(url)) {
      setShare({ label: "Link copied" });
      timer.current = setTimeout(() => setShare({ label: "Share this position" }), 2200);
    } else {
      setShare({ label: "Copy this link:", link: url });
    }
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="job-modal-title"
      onClose={handleClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      className="m-auto w-[min(760px,calc(100%-2rem))] max-w-none max-h-[min(88vh,760px)] p-0 rounded-lg bg-surface text-on-surface border border-outline-variant shadow-xl backdrop:bg-primary/50 open:flex flex-col overflow-hidden"
    >
      {role && (
        <>
          <div className="flex items-start justify-between gap-4 px-6 py-4 border-b border-outline-variant">
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-sm uppercase text-on-surface-variant">Job description</span>
              <h2 id="job-modal-title" className="font-headline text-title-lg text-on-surface">
                {role.title}
              </h2>
            </div>
            <button
              ref={closeRef}
              type="button"
              onClick={() => ref.current?.close()}
              aria-label="Close the job description"
              className="inline-flex shrink-0 items-center justify-center size-11 rounded-DEFAULT text-on-surface-variant hover:text-on-surface hover:bg-surface-container"
            >
              <Icon name="close" className="size-6" />
            </button>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto px-6 py-5">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 mb-5 font-body text-body-sm text-on-surface-variant" aria-label="Role details">
              <li className="inline-flex items-center gap-1.5">
                <Icon name="location_on" className="size-4" />
                {role.location}
              </li>
              <li className="inline-flex items-center gap-1.5">
                <Icon name="work" className="size-4" />
                {role.sectorName}
              </li>
              {role.facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
              {role.isSample && (
                <li>
                  <SampleBadge />
                </li>
              )}
            </ul>

            {!role.pickable && (
              <p className="mb-5 p-4 rounded-DEFAULT bg-accent-container text-on-accent-container font-body text-body-sm">
                {copyText.sample}
              </p>
            )}

            <div className="flex flex-col gap-4 font-body text-body-md text-on-surface">
              {role.body.length === 0 && !role.responsibilities.length && !role.requirements.length && (
                <p className="text-on-surface-variant">No further description was provided for this position.</p>
              )}
              {role.body.map((b, i) =>
                b.kind === "h" ? (
                  <h3 key={i} className="font-headline text-title-md text-on-surface pt-2">
                    {b.text}
                  </h3>
                ) : b.kind === "ul" ? (
                  <ul key={i} className="list-disc pl-5 flex flex-col gap-1.5">
                    {b.items.map((t, j) => (
                      <li key={j}>{t}</li>
                    ))}
                  </ul>
                ) : (
                  <p key={i}>{b.text}</p>
                ),
              )}
              {[
                ["Responsibilities", role.responsibilities],
                ["Requirements", role.requirements],
              ].map(([label, items]) =>
                items.length ? (
                  <div key={label as string} className="flex flex-col gap-2">
                    <h3 className="font-headline text-title-md text-on-surface pt-2">{label}</h3>
                    <ul className="list-disc pl-5 flex flex-col gap-1.5">
                      {(items as string[]).map((t, j) => (
                        <li key={j}>{t}</li>
                      ))}
                    </ul>
                  </div>
                ) : null,
              )}
            </div>

            <p className="mt-6 pt-4 border-t border-outline-variant font-label text-label-sm uppercase text-on-surface-variant">Job ID {role.ref}</p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-t border-outline-variant">
            <p className="font-body text-body-sm text-on-surface-variant">
              {!role.pickable ? "Sample roles are for illustration only." : selected ? copyText.selected : copyText.pick}
            </p>
            <div className="flex flex-wrap gap-3">
              {!role.isSample && (
                <button
                  type="button"
                  onClick={onShare}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-DEFAULT bg-surface text-on-surface border border-outline-variant font-label text-label-lg hover:bg-surface-container"
                >
                  <ShareIcon />
                  <span aria-live="polite">{share.label}</span>
                </button>
              )}
              {role.pickable ? (
                <button
                  type="button"
                  onClick={() => {
                    referring.current = true;
                    ref.current?.close();
                  }}
                  className="inline-flex items-center justify-center px-5 py-2.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90"
                >
                  {copyText.action}
                </button>
              ) : (
                <button type="button" onClick={() => ref.current?.close()} className="inline-flex items-center justify-center px-5 py-2.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90">
                  Close
                </button>
              )}
            </div>
            {share.link && <code className="basis-full p-2 rounded-DEFAULT bg-surface-container border border-outline-variant font-mono text-label-sm text-on-surface-variant break-all select-all">{share.link}</code>}
          </div>
        </>
      )}
    </dialog>
  );
}
