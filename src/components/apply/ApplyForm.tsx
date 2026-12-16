"use client";

import { useRef, useState } from "react";
import type { Role } from "@/components/referrals/types";
import { Icon } from "@/components/ui/Icon";
import { CONTACT_EMAIL } from "@/content/site";
import { EVENTS, track } from "@/lib/analytics";
import { consentError, cvError, emailError, MAX_CV_MB, nameError, phoneError } from "@/lib/apply-validation";
import { PrivacyDialog } from "./PrivacyDialog";
import { RolePicker } from "./RolePicker";

const input =
  "w-full px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline-variant text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary aria-[invalid=true]:border-error aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-error";
const labelCls = "font-label text-label-md text-on-surface";
const optional = <span className="text-on-surface-variant font-body text-body-sm">(optional)</span>;

type Field = "name" | "email" | "phone" | "cv" | "consent";
const FIELDS: Field[] = ["name", "email", "phone", "cv", "consent"];
type Banner = { tone: "info" | "ok" | "err"; text: string } | null;

type Props = {
  selected: Role | null;
  hasRoles: boolean;
  onClearSelection: () => void;
  onChooseRole: () => void;
  roles: Role[];
  onSelect: (id: string) => void;
  /** The Privacy Policy text, shown in a dialog from the consent line. */
  privacy: React.ReactNode;
};

/** The message for one field, read from the form as it is now. */
function check(f: HTMLFormElement, n: Field): string {
  const el = f.elements.namedItem(n) as HTMLInputElement;
  if (n === "cv") return cvError(el.files?.[0]);
  if (n === "consent") return consentError(el.checked);
  return { name: nameError, email: emailError, phone: phoneError }[n](el.value);
}

/** Candidate application. With a role selected it applies for that role; without one it sends the CV for future roles. */
export function ApplyForm({ selected, hasRoles, onClearSelection, onChooseRole, roles, onSelect, privacy }: Props) {
  const bannerRef = useRef<HTMLDivElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState<Banner>(null);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  // Fields the person has left (or tried to submit): only these show errors, so nothing turns red while typing a first time.
  const [touched, setTouched] = useState<Set<Field>>(new Set());

  const show = (b: Banner) => {
    setBanner(b);
    requestAnimationFrame(() => bannerRef.current?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  };

  const recheck = (e: React.SyntheticEvent<HTMLElement>, leaving = false) => {
    const el = e.target as HTMLInputElement;
    const n = el.name as Field;
    if (!FIELDS.includes(n) || !el.form) return;
    if (!leaving && !touched.has(n)) return;
    if (leaving && !touched.has(n)) setTouched((t) => new Set(t).add(n));
    setErrors((errs) => ({ ...errs, [n]: check(el.form!, n) }));
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    const f = e.currentTarget;
    const found = Object.fromEntries(FIELDS.map((n) => [n, check(f, n)])) as Record<Field, string>;
    setErrors(found);
    setTouched(new Set(FIELDS));
    const bad = FIELDS.filter((n) => found[n]);
    if (bad.length) {
      setBanner({ tone: "err", text: bad.length === 1 ? "Please fix the highlighted field." : `Please fix the ${bad.length} highlighted fields.` });
      (f.elements.namedItem(bad[0]) as HTMLElement | null)?.focus();
      return;
    }

    const data = new FormData(f);
    data.set("kind", selected ? "apply" : "register");
    data.set("job", selected ? selected.ref : "");
    data.set("consent", "yes");
    setSubmitting(true);
    show({ tone: "info", text: "Sending your application, please wait…" });
    try {
      const r = await fetch("/api/candidate", { method: "POST", body: data });
      const d = (await r.json().catch(() => null)) as { ok?: boolean; error?: string; mode?: string } | null;
      if (!r.ok || !d?.ok) throw new Error(d?.error || `The server returned status ${r.status}.`);
      track(EVENTS.jobApplySubmit, { kind: selected ? "apply" : "register" });
      const what = selected ? `Your application for ${selected.title}` : "Your CV";
      f.reset();
      setErrors({});
      setTouched(new Set());
      onClearSelection();
      show({
        tone: "ok",
        text:
          d.mode === "dry-run"
            ? `${what} passed every check. This is a test site, so nothing was saved or sent.`
            : `${what} has reached our recruitment team. If your profile fits, a recruiter will contact you by email.`,
      });
    } catch (err) {
      show({ tone: "err", text: `${err instanceof Error ? err.message : "Something went wrong."} You can also email your CV to ${CONTACT_EMAIL}.` });
    } finally {
      setSubmitting(false);
    }
  };

  /** aria wiring and the message under a field. */
  const a11y = (n: Field) => (errors[n] ? { "aria-invalid": true, "aria-describedby": `apply-${n}-error` } : {});
  const msg = (n: Field) =>
    errors[n] ? (
      <p id={`apply-${n}-error`} className="flex items-start gap-1.5 font-body text-body-sm text-error">
        <Icon name="error" className="size-4 mt-0.5 shrink-0" />
        {errors[n]}
      </p>
    ) : null;
  const tone = banner?.tone;

  return (
    <form onSubmit={onSubmit} onBlur={(e) => recheck(e, true)} onChange={(e) => {
        // File and checkbox changes are final, so check them at once; text fields wait until the person leaves them.
        const t = (e.target as unknown as HTMLInputElement).type;
        recheck(e, t === "file" || t === "checkbox");
      }} noValidate className="flex flex-col gap-6">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="apply-role" className={labelCls}>
          Role
        </label>
        <RolePicker roles={roles} selected={selected} onSelect={onSelect} onClear={onClearSelection} />
        {hasRoles && (
          <button type="button" onClick={onChooseRole} className="self-start font-label text-label-md text-primary underline underline-offset-4 hover:no-underline py-1">
            Browse roles with full descriptions
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="apply-name" className={labelCls}>
            Full name
          </label>
          <input id="apply-name" name="name" type="text" autoComplete="name" maxLength={120} className={input} {...a11y("name")} />
          {msg("name")}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="apply-email" className={labelCls}>
            Email
          </label>
          <input id="apply-email" name="email" type="email" inputMode="email" autoComplete="email" maxLength={160} className={input} {...a11y("email")} />
          {msg("email")}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="apply-phone" className={labelCls}>
            Phone {optional}
          </label>
          <input id="apply-phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={40} placeholder="+91 98765 43210" className={input} {...a11y("phone")} />
          {msg("phone")}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="apply-location" className={labelCls}>
            Current city {optional}
          </label>
          <input id="apply-location" name="location" type="text" autoComplete="address-level2" maxLength={120} className={input} />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="apply-note" className={labelCls}>
          Anything we should know? {optional}
        </label>
        <textarea id="apply-note" name="note" rows={4} maxLength={2000} placeholder="Notice period, current role, preferred locations…" className={input} />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="apply-cv" className={labelCls}>
          CV (PDF or DOCX, max {MAX_CV_MB}MB)
        </label>
        <input
          id="apply-cv"
          name="cv"
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          {...a11y("cv")}
          className="block w-full text-body-sm text-on-surface-variant file:mr-4 file:py-2 file:px-4 file:rounded-DEFAULT file:border file:border-solid file:border-outline-variant file:bg-surface file:text-on-surface file:font-label file:text-label-md hover:file:bg-surface-container file:cursor-pointer aria-[invalid=true]:file:border-error"
        />
        {msg("cv")}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-start gap-3 min-h-11">
          <input id="apply-consent" name="consent" type="checkbox" value="yes" {...a11y("consent")} className="mt-0.5 size-5 shrink-0 rounded-sm border-outline text-primary focus:ring-primary cursor-pointer aria-[invalid=true]:border-error" />
          {/* A div, not a p: the policy dialog renders inside it. */}
          <div className="font-body text-body-sm text-on-surface">
            <label htmlFor="apply-consent" className="cursor-pointer">
              I agree that MIYO Global may use my details and CV to consider me for this and similar roles, as described in the
            </label>{" "}
            <PrivacyDialog>{privacy}</PrivacyDialog>.
          </div>
        </div>
        {msg("consent")}
      </div>

      <div
        ref={bannerRef}
        role="status"
        aria-live="polite"
        className={
          banner
            ? `flex items-start gap-3 p-4 rounded-DEFAULT border font-body text-body-sm ${
                tone === "ok" ? "bg-success-container border-success text-on-success-container" : tone === "err" ? "bg-error-container border-error text-on-error-container" : "bg-surface border-outline-variant text-on-surface"
              }`
            : "sr-only"
        }
      >
        {banner && (
          <>
            <Icon name={tone === "ok" ? "check_circle" : tone === "err" ? "error" : "info"} className="size-5 shrink-0" />
            <span>{banner.text}</span>
          </>
        )}
      </div>

      <div className="flex justify-end">
        <button type="submit" disabled={submitting} className="px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed">
          {submitting ? "Sending…" : selected ? "Submit application" : "Send my CV"}
        </button>
      </div>
    </form>
  );
}
