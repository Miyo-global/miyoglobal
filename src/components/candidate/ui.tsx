import type { FormState } from "@/app/candidate/actions";

/** Shared Stitch class strings and the one-line status box used by the candidate pages. */
export const INPUT =
  "px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline-variant text-body-sm text-on-surface";
export const LABEL = "font-label text-label-md text-on-surface";
export const BTN_SUBMIT =
  "mt-2 w-full inline-flex items-center justify-center px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60";
export const CARD = "p-6 rounded-lg bg-surface border border-outline-variant";

export function Notice({ state }: { state: FormState }) {
  if (!state) return null;
  return state.error ? (
    <p
      role="alert"
      className="p-3 rounded-DEFAULT bg-error-container text-on-error-container font-body text-body-sm"
    >
      {state.error}
    </p>
  ) : state.notice ? (
    <p
      role="status"
      className="p-3 rounded-DEFAULT bg-primary-container text-on-primary-container font-body text-body-sm"
    >
      {state.notice}
    </p>
  ) : null;
}

export function AuthIntro({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="font-label text-label-sm uppercase text-on-surface-variant">
        Candidate self-service
      </span>
      <h1 className="font-headline text-headline-sm text-on-surface">
        {title}
      </h1>
      <p className="font-body text-body-sm text-on-surface-variant">{text}</p>
    </div>
  );
}
