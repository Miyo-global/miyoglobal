"use client";

import { useActionState, useEffect, useId, useRef, startTransition, type ReactNode } from "react";
import type { ActionState } from "@/server/recruit/web";
import { BTN, INPUT, Notice } from "./ui";

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

/** A form that keeps what was typed when the server says no, and announces the result. */
export function ActionForm({ action, submit, busy = "Saving…", variant = "primary", children, className = "flex flex-col gap-5", resetOnSuccess, extra }: { action: Action; submit: string; busy?: string; variant?: keyof typeof BTN; children?: ReactNode; className?: string; resetOnSuccess?: boolean; extra?: ReactNode }) {
  const [state, dispatch, pending] = useActionState(action, null);
  const ref = useRef<HTMLFormElement>(null);
  const note = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!state) return;
    if (state.ok && resetOnSuccess) ref.current?.reset();
    if (!state.ok) note.current?.focus();
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={ref}
      action={dispatch}
      onSubmit={(e) => {
        // React clears uncontrolled fields after a form action; dispatching by hand keeps them.
        e.preventDefault();
        if (pending) return;
        const by = (e.nativeEvent as SubmitEvent).submitter;
        const data = new FormData(e.currentTarget, by);
        startTransition(() => dispatch(data));
      }}
      className={className}
    >
      {children}
      <div ref={note} tabIndex={-1} aria-live="polite" className="empty:hidden focus:outline-none">
        {state?.message && <Notice tone={state.ok ? "ok" : "err"}>{state.message}</Notice>}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button className={BTN[variant]} disabled={pending} aria-busy={pending}>
          {pending ? busy : submit}
        </button>
        {extra}
      </div>
    </form>
  );
}

/** One action behind a confirmation dialog, with an optional note. */
export function ConfirmAction({ action, label, title, body, note, noteRequired, fields = {}, variant = "secondary", confirm }: { action: Action; label: string; title: string; body: string; note?: string; noteRequired?: boolean; fields?: Record<string, string | number>; variant?: keyof typeof BTN; confirm?: string }) {
  const [state, dispatch, pending] = useActionState(action, null);
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    if (state?.ok) ref.current?.close();
  }, [state]);
  return (
    <>
      <button type="button" className={BTN[variant]} onClick={() => ref.current?.showModal()}>
        {label}
      </button>
      <dialog ref={ref} aria-labelledby={`${id}-t`} className="m-auto w-[min(480px,calc(100%-2rem))] rounded-lg border border-outline-variant bg-surface p-6 text-on-surface backdrop:bg-primary/50">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            startTransition(() => dispatch(data));
          }}
        >
          <h2 id={`${id}-t`} className="font-headline text-title-lg">
            {title}
          </h2>
          <p className="font-body text-body-md text-on-surface-variant">{body}</p>
          {Object.entries(fields).map(([k, v]) => (
            <input key={k} type="hidden" name={k} value={v} />
          ))}
          {note && (
            <label className="flex flex-col gap-1.5 font-label text-label-md">
              {note}
              <textarea name="note" rows={4} maxLength={1000} required={noteRequired} className={INPUT} />
            </label>
          )}
          <div aria-live="polite">{state && !state.ok && <Notice tone="err">{state.message}</Notice>}</div>
          <div className="flex flex-wrap justify-end gap-3">
            <button type="button" className={BTN.secondary} onClick={() => ref.current?.close()}>
              Cancel
            </button>
            <button className={variant === "danger" ? BTN.danger : BTN.primary} disabled={pending}>
              {pending ? "Working…" : (confirm ?? label)}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}
