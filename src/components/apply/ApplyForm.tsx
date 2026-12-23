"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { Role } from "@/components/referrals/types";
import { Icon } from "@/components/ui/Icon";
import { CONTACT_EMAIL } from "@/content/site";
import { EVENTS, track } from "@/lib/analytics";
import { consentError, cvError, MAX_CV_MB, nameError, phoneError } from "@/lib/apply-validation";
import { PrivacyDialog } from "./PrivacyDialog";
import { RolePicker } from "./RolePicker";

const input =
  "w-full px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline-variant text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary aria-[invalid=true]:border-error aria-[invalid=true]:ring-1 aria-[invalid=true]:ring-error";
const labelCls = "font-label text-label-md text-on-surface";
const optional = <span className="text-on-surface-variant font-body text-body-sm">(optional)</span>;

type Field = "name" | "phone" | "cv" | "consent";
const FIELDS: Field[] = ["name", "phone", "cv", "consent"];

export type Viewer = { kind: "guest" } | { kind: "other" } | { kind: "candidate"; email: string; name: string; phone: string; location: string; cvName: string | null };

/** What a guest typed, kept in this tab only while they sign in. Never the CV, the consent or a code. */
const DRAFT = "miyo-apply-draft";
const DRAFT_FIELDS = ["name", "phone", "location", "note"] as const;
export function readDraft(): Record<string, string> | null {
  try {
    const d = JSON.parse(sessionStorage.getItem(DRAFT) ?? "null");
    return d && typeof d === "object" ? d : null;
  } catch {
    return null;
  }
}
type Banner = { tone: "info" | "ok" | "err"; text: string } | null;

type Props = {
  selected: Role | null;
  hasRoles: boolean;
  onClearSelection: () => void;
  onChooseRole: () => void;
  roles: Role[];
  viewer: Viewer;
  onSelect: (id: string) => void;
  /** The Privacy Policy text, shown in a dialog from the consent line. */
  privacy: React.ReactNode;
};

/** The message for one field, read from the form as it is now. */
function check(f: HTMLFormElement, n: Field, hasCv: boolean): string {
  const el = f.elements.namedItem(n) as HTMLInputElement | null;
  if (!el) return "";
  if (n === "cv") return hasCv && !el.files?.length ? "" : cvError(el.files?.[0]);
  if (n === "consent") return consentError(el.checked);
  return { name: nameError, phone: phoneError }[n](el.value);
}

/** Candidate application. With a role selected it applies for that role; without one it sends the CV for future roles. */
export function ApplyForm({ selected, hasRoles, onClearSelection, onChooseRole, roles, viewer, onSelect, privacy }: Props) {
  const router = useRouter();
  const me = viewer.kind === "candidate" ? viewer : null;
  const formRef = useRef<HTMLFormElement>(null);
  // One key per form fill: a retry after a lost connection returns the first result instead of a second application.
  const submissionKey = useRef("");
  const [done, setDone] = useState<{ ref: string; id: string; what: string } | null>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState<Banner>(null);
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  // Fields the person has left (or tried to submit): only these show errors, so nothing turns red while typing a first time.
  const [touched, setTouched] = useState<Set<Field>>(new Set());

  useEffect(() => {
    const d = readDraft();
    const f = formRef.current;
    if (!d || !f) return;
    for (const k of DRAFT_FIELDS) {
      const el = f.elements.namedItem(k) as HTMLInputElement | null;
      if (el && typeof d[k] === "string" && d[k]) el.value = d[k];
    }
    if (me) sessionStorage.removeItem(DRAFT);
  }, [me]);

  const signInFirst = (f: HTMLFormElement) => {
    const data = new FormData(f);
    try {
      sessionStorage.setItem(DRAFT, JSON.stringify(Object.fromEntries(DRAFT_FIELDS.map((k) => [k, String(data.get(k) ?? "")]))));
    } catch {}
    const back = `/apply${selected ? `?job=${encodeURIComponent(selected.ref)}` : ""}#application`;
    router.push(`/login/candidate?next=${encodeURIComponent(back)}`);
  };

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
    setErrors((errs) => ({ ...errs, [n]: check(el.form!, n, Boolean(me?.cvName)) }));
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    const f = e.currentTarget;
    const found = Object.fromEntries(FIELDS.map((n) => [n, check(f, n, Boolean(me?.cvName))])) as Record<Field, string>;
    setErrors(found);
    setTouched(new Set(FIELDS));
    const bad = FIELDS.filter((n) => found[n]);
    if (bad.length) {
      setBanner({ tone: "err", text: bad.length === 1 ? "Please fix the highlighted field." : `Please fix the ${bad.length} highlighted fields.` });
      (f.elements.namedItem(bad[0]) as HTMLElement | null)?.focus();
      return;
    }

    if (!me) return signInFirst(f);
    const data = new FormData(f);
    submissionKey.current ||= crypto.randomUUID();
    data.set("submissionKey", submissionKey.current);
    data.set("job", selected ? selected.ref : "");
    data.set("consent", "yes");
    setSubmitting(true);
    show({ tone: "info", text: "Sending your application, please wait…" });
    try {
      const r = await fetch("/api/candidate", { method: "POST", body: data });
      const d = (await r.json().catch(() => null)) as { ok?: boolean; error?: string; code?: string; ref: string; id: string } | null;
      if (d?.code === "UNAUTHENTICATED") return signInFirst(f);
      if (!r.ok || !d?.ok) throw new Error(d?.error || `The server returned status ${r.status}.`);
      track(EVENTS.jobApplySubmit, { kind: selected ? "apply" : "register" });
      const what = selected ? `Your application for ${selected.title}` : "Your CV";
      submissionKey.current = "";
      setBanner(null);
      setErrors({});
      setTouched(new Set());
      onClearSelection();
      setDone({ ref: d.ref, id: d.id, what });
      requestAnimationFrame(() => document.getElementById("application-done")?.focus());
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

  if (viewer.kind === "other")
    return (
      <p className="font-body text-body-md text-on-surface">
        You are signed in with a company or MIYO Desk account. Applications need a candidate account: <Link href="/login" className="font-semibold text-primary underline underline-offset-4">open your workspace</Link> and log out first.
      </p>
    );

  if (done)
    return (
      <div id="application-done" tabIndex={-1} role="status" className="flex flex-col gap-4 focus:outline-none">
        <p className="flex items-center gap-2 font-headline text-title-lg text-on-surface">
          <Icon name="check_circle" className="size-6 text-success" />
          {done.what} has been received
        </p>
        <p className="font-body text-body-md text-on-surface">
          Your reference is <strong data-testid="application-ref">{done.ref}</strong>. If your profile fits, a recruiter will contact you by email.
        </p>
        <div className="flex flex-wrap gap-3">
          <Link href={`/candidate/applications/${done.id}`} className="px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90">
            Follow this application
          </Link>
          <button type="button" onClick={() => setDone(null)} className="px-6 py-3 rounded-DEFAULT border border-outline-variant bg-surface font-label text-label-lg hover:bg-surface-container">
            Apply for another role
          </button>
        </div>
      </div>
    );

  return (
    <form ref={formRef} onSubmit={onSubmit} onBlur={(e) => recheck(e, true)} onChange={(e) => {
        // File and checkbox changes are final, so check them at once; text fields wait until the person leaves them.
        const t = (e.target as unknown as HTMLInputElement).type;
        recheck(e, t === "file" || t === "checkbox");
      }} noValidate className="flex flex-col gap-6">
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
          <input id="apply-name" name="name" type="text" defaultValue={me?.name} autoComplete="name" maxLength={120} className={input} {...a11y("name")} />
          {msg("name")}
        </div>
        <div className="flex flex-col gap-1.5">
          {me ? <label htmlFor="apply-email" className={labelCls}>Email</label> : <span className={labelCls}>Email</span>}
          {me ? (
            <>
              <input id="apply-email" type="email" value={me.email} readOnly aria-describedby="apply-email-note" className={`${input} read-only:bg-surface-container`} />
              <p id="apply-email-note" className="flex items-center gap-1.5 font-body text-body-sm text-on-surface-variant">
                <Icon name="check_circle" className="size-4 text-success" />
                Verified. We reply to this address.
              </p>
            </>
          ) : (
            <p id="apply-email" className="py-2.5 font-body text-body-sm text-on-surface-variant">You confirm your email in the next step.</p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="apply-phone" className={labelCls}>
            Phone {optional}
          </label>
          <input id="apply-phone" name="phone" type="tel" inputMode="tel" defaultValue={me?.phone} autoComplete="tel" maxLength={40} placeholder="+91 98765 43210" className={input} {...a11y("phone")} />
          {msg("phone")}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="apply-location" className={labelCls}>
            Current city {optional}
          </label>
          <input id="apply-location" name="location" type="text" defaultValue={me?.location} autoComplete="address-level2" maxLength={120} className={input} />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="apply-note" className={labelCls}>
          Anything we should know? {optional}
        </label>
        <textarea id="apply-note" name="note" rows={4} maxLength={2000} placeholder="Notice period, current role, preferred locations…" className={input} />
      </div>

      {me ? (
        <>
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
        {me?.cvName && <p className="font-body text-body-sm text-on-surface-variant">Leave this empty to use the CV on your profile: {me.cvName}</p>}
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

      {selected && (
        <div className="flex items-start gap-3 min-h-11">
          <input id="apply-share" name="share" type="checkbox" value="yes" className="mt-0.5 size-5 shrink-0 rounded-sm border-outline text-primary focus:ring-primary cursor-pointer" />
          <label htmlFor="apply-share" className="cursor-pointer font-body text-body-sm text-on-surface">
            If I am shortlisted, MIYO Global may show my name, location and CV to the hiring company for this role. {optional} You can change this later in your dashboard.
          </label>
        </div>
      )}
        </>
      ) : (
        <p className="p-4 rounded-DEFAULT border border-outline-variant bg-surface font-body text-body-sm text-on-surface">Next, confirm your email with a one-time code. You come back here to attach your CV and send the application. What you typed stays in this tab.</p>
      )}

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
          {submitting ? "Sending…" : !me ? "Continue with email" : selected ? "Submit application" : "Send my CV"}
        </button>
      </div>
    </form>
  );
}
