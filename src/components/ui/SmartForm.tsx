"use client";

import { useRef, useState, type ReactNode } from "react";
import { track, type EventName } from "@/lib/analytics";
import { CONTACT_EMAIL } from "@/content/site";

type State = { kind: "idle" } | { kind: "sending" } | { kind: "error"; errors: { id: string; text: string }[]; message?: string } | { kind: "done"; dryRun: boolean };

const messageFor = (el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, label: string) => {
  const v = el.validity;
  if (v.valueMissing) return el.type === "checkbox" ? "Please tick to continue." : `Please add your ${label.toLowerCase()}.`;
  if (v.typeMismatch && el.type === "email") return "Please use a valid email address.";
  if (v.tooLong) return `${label} is too long.`;
  return el.validationMessage || `Please check your ${label.toLowerCase()}.`;
};

/**
 * Client island for every site form: native constraint validation, an aria-live error summary that links to each field,
 * inline field errors, multipart POST, success and failure states (failure always offers the email fallback).
 */
export function SmartForm({
  endpoint,
  children,
  submitLabel,
  success,
  event,
  className,
  hidden,
  validate,
}: {
  endpoint: string;
  children: ReactNode;
  submitLabel: string;
  success: { title: string; text: string };
  event?: EventName;
  className?: string;
  hidden?: Record<string, string>;
  validate?: (form: HTMLFormElement) => { id: string; text: string }[];
}) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const summary = useRef<HTMLDivElement>(null);
  const done = useRef<HTMLDivElement>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    form.querySelectorAll("[aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
    form.querySelectorAll(".field-error").forEach((el) => (el.textContent = ""));
    const errors: { id: string; text: string }[] = [];
    for (const el of Array.from(form.elements) as (HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement)[]) {
      if (!("validity" in el) || !el.id || el.closest(".hp") || el.validity.valid) continue;
      const label = form.querySelector(`label[for="${el.id}"]`)?.firstChild?.textContent?.trim() ?? el.name;
      errors.push({ id: el.id, text: messageFor(el, label) });
    }
    errors.push(...(validate?.(form) ?? []));
    if (errors.length) {
      for (const err of errors) {
        document.getElementById(err.id)?.setAttribute("aria-invalid", "true");
        const slot = document.getElementById(`${err.id}-err`);
        if (slot) slot.textContent = err.text;
      }
      setState({ kind: "error", errors });
      requestAnimationFrame(() => summary.current?.focus());
      return;
    }
    setState({ kind: "sending" });
    const data = new FormData(form);
    for (const [k, v] of Object.entries(hidden ?? {})) data.set(k, v);
    try {
      const res = await fetch(endpoint, { method: "POST", body: data, headers: { "X-Requested-With": "fetch" } });
      const json: { ok?: boolean; error?: string; mode?: string } = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        if (event) track(event);
        if (data.get("cv") instanceof File && (data.get("cv") as File).size) track("cv_upload");
        form.reset();
        setState({ kind: "done", dryRun: json.mode === "dry-run" });
        requestAnimationFrame(() => done.current?.focus());
      } else {
        setState({ kind: "error", errors: [], message: json.error });
        requestAnimationFrame(() => summary.current?.focus());
      }
    } catch {
      setState({ kind: "error", errors: [], message: "Network error." });
      requestAnimationFrame(() => summary.current?.focus());
    }
  }

  if (state.kind === "done") {
    return (
      <div ref={done} tabIndex={-1} className="form-done" role="status">
        <p className="mono form-done-eyebrow">{state.dryRun ? "Received · staging dry run" : "Received"}</p>
        <h2 className="h3">{success.title}</h2>
        <p className="muted">{success.text}</p>
        {state.dryRun && <p className="small muted">Staging: this submission was validated but not sent.</p>}
        <button type="button" className="btn btn-ghost" onClick={() => setState({ kind: "idle" })}>
          <span>Send another</span>
        </button>
      </div>
    );
  }

  return (
    <form noValidate className={`smart-form${className ? ` ${className}` : ""}`} method="post" action={endpoint} onSubmit={onSubmit} encType="multipart/form-data">
      <div ref={summary} tabIndex={-1} className="form-summary" aria-live="assertive" role={state.kind === "error" ? "alert" : undefined}>
        {state.kind === "error" && state.errors.length > 0 && (
          <>
            <p className="form-summary-title">Please fix {state.errors.length === 1 ? "this field" : `these ${state.errors.length} fields`}:</p>
            <ul>
              {state.errors.map((err) => (
                <li key={err.id}>
                  <a href={`#${err.id}`}>{err.text}</a>
                </li>
              ))}
            </ul>
          </>
        )}
        {state.kind === "error" && state.errors.length === 0 && (
          <p className="form-summary-title">
            {state.message ?? "Something went wrong."} You can also email{" "}
            <a className="link" href={`mailto:${CONTACT_EMAIL}`}>
              {CONTACT_EMAIL}
            </a>
            .
          </p>
        )}
      </div>
      <div className="form-grid">{children}</div>
      <div className="form-actions">
        <button className="btn btn-primary" type="submit" disabled={state.kind === "sending"} aria-disabled={state.kind === "sending"}>
          <span>{state.kind === "sending" ? "Sending…" : submitLabel}</span>
        </button>
      </div>
    </form>
  );
}
