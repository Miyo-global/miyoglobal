"use client";

import { useRef, useState, type FormEvent } from "react";
import { track } from "@/lib/analytics";
import { CONTACT_EMAIL } from "@/content/site";

type Kind = "general" | "brief";
type Errors = Partial<Record<"name" | "email" | "message" | "role", string>>;
type Status = { state: "idle" } | { state: "sending" } | { state: "error"; text: string } | { state: "done"; dryRun: boolean };

const HIRING_TYPES = [
  { value: "permanent", label: "Permanent hire" },
  { value: "contract", label: "Contract" },
  { value: "executive-search", label: "Executive search" },
  { value: "managed-team", label: "Managed team" },
  { value: "gcc-build-out", label: "GCC build-out" },
  { value: "not-sure", label: "Not sure yet" },
] as const;

const LOCATIONS = [
  { value: "india", label: "India" },
  { value: "uae", label: "UAE" },
  { value: "both", label: "India and the UAE" },
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const control =
  "w-full px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline-variant font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary focus:outline-none aria-[invalid=true]:border-error";

function Field({
  id,
  label,
  error,
  hint,
  optional,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  hint?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-label text-label-md text-on-surface">
        {label}
        {optional && <span className="text-on-surface-variant font-normal"> (optional)</span>}
      </label>
      {children}
      {hint && (
        <p id={`${id}-hint`} className="font-body text-body-sm text-on-surface-variant">
          {hint}
        </p>
      )}
      <p id={`${id}-err`} className="font-body text-body-sm text-error empty:hidden">
        {error ?? ""}
      </p>
    </div>
  );
}

/** Enquiry form for /contact: a general question or a hiring brief, posted to /api/contact. */
export function ContactForm() {
  const [kind, setKind] = useState<Kind>("general");
  const [errors, setErrors] = useState<Errors>({});
  const [status, setStatus] = useState<Status>({ state: "idle" });
  const formRef = useRef<HTMLFormElement>(null);
  const doneRef = useRef<HTMLDivElement>(null);

  const describe = (id: keyof Errors, hint = false) => [hint ? `c-${id}-hint` : "", errors[id] ? `c-${id}-err` : ""].filter(Boolean).join(" ") || undefined;

  function validate(form: HTMLFormElement): Errors {
    const v = (n: string) => String(new FormData(form).get(n) ?? "").trim();
    const e: Errors = {};
    if (!v("name")) e.name = "Please add your name.";
    if (!v("email")) e.email = "Please add your work email.";
    else if (!EMAIL_RE.test(v("email"))) e.email = "Please use a valid email address, like you@company.com.";
    if (kind === "brief" && !v("role")) e.role = "Please add the role or capability you need.";
    if (kind === "general" && !v("message")) e.message = "Please tell us what you need.";
    return e;
  }

  async function onSubmit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const found = validate(form);
    setErrors(found);
    const first = (["name", "email", "role", "message"] as const).find((k) => found[k]);
    if (first) {
      setStatus({ state: "error", text: "Please check the highlighted fields." });
      form.querySelector<HTMLElement>(`#c-${first}`)?.focus();
      return;
    }
    setStatus({ state: "sending" });
    const data = new FormData(form);
    data.set("kind", kind);
    try {
      const res = await fetch("/api/contact", { method: "POST", body: data, headers: { "X-Requested-With": "fetch" } });
      const json: { ok?: boolean; error?: string; mode?: string } = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        track(kind === "brief" ? "brief_submit" : "contact_submit");
        form.reset();
        setStatus({ state: "done", dryRun: json.mode === "dry-run" });
        requestAnimationFrame(() => doneRef.current?.focus());
      } else {
        setStatus({ state: "error", text: json.error ?? `Something went wrong. Please try again or email ${CONTACT_EMAIL}.` });
      }
    } catch {
      setStatus({ state: "error", text: `We could not reach the server. Please try again or email ${CONTACT_EMAIL}.` });
    }
  }

  if (status.state === "done") {
    return (
      <div ref={doneRef} tabIndex={-1} className="flex flex-col gap-4 p-6 rounded-DEFAULT bg-success-container text-on-success-container focus:outline-none" role="status">
        <h3 className="font-headline text-title-lg">{kind === "brief" ? "Brief received" : "Message received"}</h3>
        <p className="font-body text-body-md">
          Thank you. We will reply from{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="underline">
            {CONTACT_EMAIL}
          </a>
          {kind === "brief" ? " with a plan and ramp-up timelines." : "."}
        </p>
        {status.dryRun && <p className="font-body text-body-sm">Note: this is the staging site, so the form was checked but no message was sent.</p>}
        <div>
          <button
            type="button"
            onClick={() => setStatus({ state: "idle" })}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-DEFAULT border border-on-success-container font-label text-label-lg hover:bg-surface transition-colors duration-state-change"
          >
            Send another enquiry
          </button>
        </div>
      </div>
    );
  }

  const sending = status.state === "sending";

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-5" aria-describedby="contact-status">
      <div role="status" aria-live="polite" id="contact-status" className="empty:hidden">
        {status.state === "error" ? (
          <p className="p-4 rounded-DEFAULT border border-error bg-error-container text-on-error-container font-body text-body-sm">{status.text}</p>
        ) : sending ? (
          <p className="sr-only">Sending</p>
        ) : null}
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="font-label text-label-md text-on-surface mb-1.5">What is this about?</legend>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(
            [
              { value: "general", label: "A general enquiry" },
              { value: "brief", label: "A hiring brief" },
            ] as const
          ).map((o) => (
            <label
              key={o.value}
              className="flex items-center gap-3 px-4 py-3 rounded-DEFAULT border border-outline-variant bg-surface font-body text-body-md text-on-surface cursor-pointer has-[:checked]:border-primary has-[:checked]:ring-1 has-[:checked]:ring-primary"
            >
              <input
                type="radio"
                name="kind-choice"
                value={o.value}
                checked={kind === o.value}
                onChange={() => {
                  setKind(o.value);
                  setErrors({});
                  if (status.state === "error") setStatus({ state: "idle" });
                }}
                className="text-primary focus:ring-primary"
              />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Field id="c-name" label="Name" error={errors.name}>
          <input id="c-name" name="name" type="text" required maxLength={120} autoComplete="name" placeholder="Your full name" aria-invalid={errors.name ? true : undefined} aria-describedby={describe("name")} className={control} />
        </Field>
        <Field id="c-email" label="Work email" error={errors.email}>
          <input id="c-email" name="email" type="email" required maxLength={160} autoComplete="email" placeholder="you@company.com" aria-invalid={errors.email ? true : undefined} aria-describedby={describe("email")} className={control} />
        </Field>
      </div>

      <Field id="c-company" label="Company" optional>
        <input id="c-company" name="company" type="text" maxLength={160} autoComplete="organization" placeholder="Organisation name" className={control} />
      </Field>

      {kind === "brief" && (
        <>
          <Field id="c-role" label="Role or capability" error={errors.role} hint="For example: three data engineers, or a GCC leadership team.">
            <input id="c-role" name="role" type="text" required maxLength={200} aria-invalid={errors.role ? true : undefined} aria-describedby={describe("role", true)} className={control} />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field id="c-hiringType" label="Hiring type" optional>
              <select id="c-hiringType" name="hiringType" defaultValue="" className={control}>
                <option value="">Select</option>
                {HIRING_TYPES.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="c-headcount" label="Headcount" optional>
              <input id="c-headcount" name="headcount" type="text" maxLength={40} className={control} />
            </Field>
            <Field id="c-location" label="Location" optional>
              <select id="c-location" name="location" defaultValue="" className={control}>
                <option value="">Select</option>
                {LOCATIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field id="c-timeline" label="Timeline" optional>
              <input id="c-timeline" name="timeline" type="text" maxLength={120} className={control} />
            </Field>
          </div>
        </>
      )}

      <Field id="c-message" label={kind === "brief" ? "Anything else" : "What do you need?"} error={errors.message} optional={kind === "brief"}>
        <textarea
          id="c-message"
          name="message"
          rows={5}
          maxLength={4000}
          required={kind === "general"}
          placeholder="Share roles, team size, target locations, or digital programme scope."
          aria-invalid={errors.message ? true : undefined}
          aria-describedby={describe("message")}
          className={control}
        />
      </Field>

      {/* Honeypot: hidden from people and assistive tech; bots that fill it are dropped server-side. */}
      <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <label htmlFor="c-website">Website</label>
        <input id="c-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      <div className="pt-2">
        <button
          type="submit"
          disabled={sending}
          className="inline-flex items-center justify-center px-6 py-3.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60 transition-opacity duration-state-change"
        >
          {sending ? "Sending..." : kind === "brief" ? "Send brief" : "Send enquiry"}
        </button>
      </div>
    </form>
  );
}
