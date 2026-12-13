"use client";

import { useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { EVENTS, track } from "@/lib/analytics";
import { CONTACT_EMAIL } from "@/content/site";
import { PolicyButton } from "./PolicyModal";
import type { Role } from "./types";

const MAX_RESUME_MB = 3;
const MAX_RESUME_BYTES = MAX_RESUME_MB * 1024 * 1024;
const MIME: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};

const input =
  "w-full px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline-variant text-body-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary aria-[invalid=true]:border-error";
const labelCls = "font-label text-label-md text-on-surface";

const digits = (s: string) => s.replace(/\D/g, "");
const okEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

type Banner = { tone: "info" | "ok" | "err"; text: string } | null;

function readBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(new Error("read"));
    r.onload = () => resolve(String(r.result ?? "").split(",")[1] ?? "");
    r.readAsDataURL(file);
  });
}

type Props = {
  selected: Role | null;
  onClearSelection: () => void;
  /** Move focus to the list of open roles. */
  onChooseRole: () => void;
  hasRoles: boolean;
  /** Roles for the Position dropdown. */
  roles: Role[];
  onSelect: (id: string) => void;
};

export function ReferralForm({ selected, onClearSelection, onChooseRole, hasRoles, roles, onSelect }: Props) {
  const formRef = useRef<HTMLFormElement>(null);
  const bannerRef = useRef<HTMLDivElement>(null);
  const [ack, setAck] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [banner, setBanner] = useState<Banner>(null);
  const [invalid, setInvalid] = useState("");

  const show = (b: Banner) => {
    setBanner(b);
    requestAnimationFrame(() => bannerRef.current?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  };

  const clear = () => {
    formRef.current?.reset();
    setAck(false);
    setInvalid("");
    setBanner(null);
    onClearSelection();
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting) return;
    const f = e.currentTarget;
    const val = (name: string) => String(new FormData(f).get(name) ?? "").trim();
    const file = (f.elements.namedItem("resume") as HTMLInputElement).files?.[0];
    const ext = file ? Object.keys(MIME).find((x) => file.name.toLowerCase().endsWith(x)) : undefined;

    const fail = (name: string, text: string) => {
      setInvalid(name);
      show({ tone: "err", text });
      const el = name === "position" ? document.getElementById("position") : (f.elements.namedItem(name) as HTMLElement | null);
      if (el) el.focus();
      else onChooseRole();
    };
    if (!val("referrerName")) return fail("referrerName", "Please enter your name.");
    if (!okEmail(val("referrerContact"))) return fail("referrerContact", "Please enter a valid referrer email.");
    if (digits(val("referrerPhone")).length !== 10) return fail("referrerPhone", "Referrer phone must be exactly 10 digits.");
    if (!val("candidateName")) return fail("candidateName", "Please enter the candidate name.");
    if (!okEmail(val("candidateEmail"))) return fail("candidateEmail", "Please enter a valid candidate email.");
    if (digits(val("candidatePhone")).length !== 10) return fail("candidatePhone", "Candidate phone must be exactly 10 digits.");
    if (!selected || !selected.pickable) return fail("position", "Please select a position from the open mandates.");
    if (!file) return fail("resume", "Please upload the candidate's resume.");
    if (!ext) return fail("resume", "Resume must be a PDF or DOCX file.");
    if (file.size > MAX_RESUME_BYTES) return fail("resume", `Resume must be less than ${MAX_RESUME_MB}MB.`);
    if (!ack) return fail("ack", "Please acknowledge the referral policy.");
    setInvalid("");

    setSubmitting(true);
    show({ tone: "info", text: "Uploading the resume and submitting the referral, please wait…" });
    let resumeBase64 = "";
    try {
      resumeBase64 = await readBase64(file);
    } catch {
      setSubmitting(false);
      show({ tone: "err", text: "Could not read the resume file. Please try again." });
      return;
    }
    const payload = {
      referrerName: val("referrerName"),
      referrerContact: val("referrerContact"),
      referrerPhone: digits(val("referrerPhone")),
      candidateName: val("candidateName"),
      candidateEmail: val("candidateEmail"),
      candidatePhone: digits(val("candidatePhone")),
      jobApplied: selected.title.slice(0, 200),
      jobId: selected.ref,
      jobDescription: selected.text,
      resumeBase64,
      resumeMimeType: MIME[ext],
      resumeFileName: file.name.slice(0, 200),
      website: val("website"),
    };
    try {
      const r = await fetch("/api/referral", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const d = (await r.json().catch(() => null)) as { status?: string; message?: string; mode?: string } | null;
      if (!r.ok || d?.status !== "success") throw new Error(d?.message || `server returned status ${r.status}`);
      track(EVENTS.referralSubmit);
      formRef.current?.reset();
      setAck(false);
      onClearSelection();
      show({
        tone: "ok",
        text:
          d.mode === "dry-run"
            ? `Referral checked. ${file.name} passed every check. This is a test site, so nothing was saved or sent.`
            : d.mode === "portal"
              ? `Referral submitted. You can see it under My Referrals in your candidate account.`
              : `Referral submitted. ${file.name} has been saved, the referral log is updated, and the hiring team has been notified.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "unknown error";
      show({ tone: "err", text: `Submission failed: ${msg}. Please try again, or email ${CONTACT_EMAIL}.` });
    } finally {
      setSubmitting(false);
    }
  };

  const inv = (name: string) => (invalid === name ? true : undefined);
  const tone = banner?.tone;

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className="flex flex-col gap-6">
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] size-px opacity-0" />

      <label className="flex items-start gap-3 cursor-pointer min-h-11">
        <input
          id="ack"
          name="ack"
          type="checkbox"
          checked={ack}
          onChange={(e) => setAck(e.target.checked)}
          aria-invalid={inv("ack")}
          className="mt-0.5 size-5 shrink-0 rounded-sm border-outline text-primary focus:ring-primary"
        />
        <span className="font-body text-body-sm text-on-surface">
          I acknowledge and agree to the{" "}
          <PolicyButton className="font-semibold text-primary underline underline-offset-4 hover:no-underline">Referral Policy 2026</PolicyButton>.
        </span>
      </label>

      <fieldset className="flex flex-col gap-4 pt-4 border-t border-outline-variant">
        <legend className="float-left w-full font-headline text-title-md text-on-surface mb-1">Your details</legend>
        <p className="clear-left font-body text-body-sm text-on-surface-variant">This is your information, as the person making the referral.</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="referrerName" className={labelCls}>Name</label>
            <input id="referrerName" name="referrerName" type="text" autoComplete="name" maxLength={120} placeholder="Your full name" aria-invalid={inv("referrerName")} className={input} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="referrerContact" className={labelCls}>Email</label>
            <input id="referrerContact" name="referrerContact" type="email" autoComplete="email" maxLength={160} placeholder="you@company.com" aria-invalid={inv("referrerContact")} className={input} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="referrerPhone" className={labelCls}>Phone (10 digits)</label>
            <input id="referrerPhone" name="referrerPhone" type="tel" inputMode="numeric" autoComplete="tel" maxLength={20} placeholder="10-digit mobile number" aria-invalid={inv("referrerPhone")} className={input} />
          </div>
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4 pt-4 border-t border-outline-variant">
        <legend className="float-left w-full font-headline text-title-md text-on-surface mb-1">Candidate details</legend>
        <p className="clear-left font-body text-body-sm text-on-surface-variant">Information about the candidate you are referring.</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="candidateName" className={labelCls}>Candidate name</label>
            <input id="candidateName" name="candidateName" type="text" autoComplete="off" maxLength={120} placeholder="Candidate full name" aria-invalid={inv("candidateName")} className={input} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="candidateEmail" className={labelCls}>Candidate email</label>
            <input id="candidateEmail" name="candidateEmail" type="email" autoComplete="off" maxLength={160} placeholder="candidate@email.com" aria-invalid={inv("candidateEmail")} className={input} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="candidatePhone" className={labelCls}>Candidate phone (10 digits)</label>
            <input id="candidatePhone" name="candidatePhone" type="tel" inputMode="numeric" autoComplete="off" maxLength={20} placeholder="10-digit mobile number" aria-invalid={inv("candidatePhone")} className={input} />
          </div>
        </div>
      </fieldset>

      <div className="flex flex-col gap-4 pt-4 border-t border-outline-variant">
        <div className="flex flex-col gap-1.5">
          <label id="position-label" htmlFor="position" className={labelCls}>
            Position
          </label>
          {hasRoles ? (
            <select
              id="position"
              value={selected?.id ?? ""}
              onChange={(e) => onSelect(e.target.value)}
              aria-invalid={invalid === "position" || undefined}
              className={`w-full rounded-DEFAULT bg-surface border px-3.5 py-2.5 font-body text-body-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary ${invalid === "position" ? "border-error" : selected ? "border-primary" : "border-outline-variant"}`}
            >
              <option value="">Select a position…</option>
              {roles
                .filter((r) => r.pickable)
                .map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title} · {r.location} · ID {r.ref}
                  </option>
                ))}
            </select>
          ) : (
            <p className="px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline-variant font-body text-body-sm text-on-surface-variant">No open positions are available to select right now.</p>
          )}
          {hasRoles && (
            <button type="button" onClick={onChooseRole} className="self-start font-label text-label-md text-primary underline underline-offset-4 hover:no-underline py-1">
              Browse roles with full descriptions
            </button>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="resume" className={labelCls}>
            Resume (PDF or DOCX, max 3MB)
          </label>
          <input
            id="resume"
            name="resume"
            type="file"
            accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
            aria-describedby="resume-hint"
            aria-invalid={inv("resume")}
            className="block w-full text-body-sm text-on-surface-variant file:mr-4 file:py-2 file:px-4 file:rounded-DEFAULT file:border file:border-solid file:border-outline-variant file:bg-surface file:text-on-surface file:font-label file:text-label-md hover:file:bg-surface-container file:cursor-pointer"
          />
          <span id="resume-hint" className="font-body text-body-sm text-on-surface-variant">
            Upload the candidate&apos;s resume. Supported formats: PDF, DOCX. Max size: 3MB.
          </span>
        </div>
      </div>

      <div
        id="referral-status"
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

      <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
        <button type="button" onClick={clear} className="px-5 py-2.5 rounded-DEFAULT bg-surface text-on-surface border border-outline-variant font-label text-label-lg hover:bg-surface-container">
          Clear form
        </button>
        <button
          type="submit"
          disabled={submitting || !ack}
          className="px-6 py-2.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {submitting ? "Submitting…" : "Submit referral"}
        </button>
      </div>
      {!ack && <p className="-mt-3 text-right font-body text-body-sm text-on-surface-variant">Tick the policy acknowledgement above to enable submission.</p>}
    </form>
  );
}
