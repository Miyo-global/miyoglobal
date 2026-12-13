"use client";

import Link from "next/link";
import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import { submitApplication, type ApplyState } from "@/app/(apply)/careers/[slug]/apply/actions";
import { Icon } from "@/components/ui/Icon";
import type { Profile, ScreeningQuestion } from "@/lib/portal";

const input = "px-3.5 py-2.5 rounded-DEFAULT bg-surface border border-outline-variant text-body-sm text-on-surface";
const label = "font-label text-label-md text-on-surface";
const h2 = "font-headline text-title-lg text-on-surface pb-2 border-b border-outline-variant";
const NOTICE = [
  ["30", "30 days"],
  ["60", "60 days"],
  ["90", "90 days"],
  ["0", "Immediate"],
] as const;
const STEPS = ["1. Profile", "2. Resume", "3. Screening", "4. Confirm"];

type Props = { slug: string; jobRef: string; title: string; facts: string; questions: ScreeningQuestion[]; profile: Profile | null; base?: string };

/** Stitch apply_for_job: one form, a step bar that fills as each section is completed, a local draft (never the file), and the success panel. */
export function ApplyJobForm({ slug, jobRef, title, facts, questions, profile, base = "/careers" }: Props) {
  const [state, action, pending] = useActionState<ApplyState, FormData>(submitApplication, null);
  const formRef = useRef<HTMLFormElement>(null);
  const [done, setDone] = useState([false, false, false, false]);
  const [draft, setDraft] = useState<"none" | "auto" | "saved">("none");
  const key = `mg-apply-draft:${jobRef}`;

  const values = () => {
    const out: Record<string, string> = {};
    for (const [k, v] of new FormData(formRef.current!)) if (typeof v === "string" && k !== "slug") out[k] = v;
    return out;
  };
  const measure = () => {
    const f = formRef.current;
    if (!f) return;
    const v = values();
    const filled = (...ks: string[]) => ks.every((k) => (v[k] ?? "").trim());
    const cv = (f.elements.namedItem("cv") as HTMLInputElement).files?.length;
    setDone([
      filled("name", "email", "phone", "location"),
      filled("experienceYears", "expectedCtc") && Boolean(cv),
      questions.every((q) => !q.required || filled(`q:${q.id}`)) && (questions.length > 0 || filled("experienceYears", "expectedCtc")),
      v.consent === "on",
    ]);
  };
  const save = (kind: "auto" | "saved") => {
    try {
      localStorage.setItem(key, JSON.stringify(values()));
      setDraft(kind);
    } catch {}
  };

  // Restore a saved draft once (the file input cannot be restored).
  useEffect(() => {
    const f = formRef.current;
    try {
      const saved = JSON.parse(localStorage.getItem(key) ?? "null") as Record<string, string> | null;
      if (f && saved) {
        for (const [k, v] of Object.entries(saved)) {
          const el = f.elements.namedItem(k);
          if (el instanceof HTMLInputElement && el.type === "checkbox") el.checked = v === "on";
          else if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement || el instanceof HTMLSelectElement) el.value = v;
        }
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setDraft("auto");
      }
    } catch {}
    measure();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const ok = state?.ok === true;
  useEffect(() => {
    if (!ok) return;
    try {
      localStorage.removeItem(key);
    } catch {}
    window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [ok, key]);

  return (
    <>
      <div className="p-6 rounded-lg bg-surface border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="font-label text-label-sm uppercase text-on-surface-variant">Application for Job ID: {jobRef}</span>
          <h1 className="font-headline text-headline-sm text-on-surface mt-1">{title}</h1>
          <p className="font-body text-body-sm text-on-surface-variant">{facts}</p>
        </div>
        {draft !== "none" && !ok && (
          <span className="px-3 py-1 rounded-full bg-accent-container text-on-accent-container font-label text-label-sm self-start sm:self-center">Draft Auto-Saved</span>
        )}
      </div>

      <div className="grid grid-cols-4 gap-3" aria-label="Application Steps">
        {STEPS.map((s, i) => (
          <div
            key={s}
            className={`p-3 rounded-DEFAULT font-label text-label-sm text-center ${ok || done[i] ? "bg-primary text-on-primary" : "bg-surface border border-outline-variant text-on-surface"}`}
          >
            {s}
          </div>
        ))}
      </div>

      {ok ? (
        <div className="p-8 rounded-lg bg-success-container border border-success text-on-success-container flex flex-col gap-4" role="status">
          <div className="flex items-center gap-3">
            <Icon name="check_circle" className="size-6" />
            <h2 className="font-headline text-headline-sm">Application Submitted Successfully</h2>
          </div>
          <p className="font-body text-body-md">
            Your application for{" "}
            <strong>
              {title} ({jobRef})
            </strong>{" "}
            has been received.
            {state.code && (
              <>
                {" "}
                Your unique Application ID is <strong className="tabular-nums">{state.code}</strong>.
              </>
            )}{" "}
            An acknowledgement email has been queued for your inbox.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link href="/candidate" className="px-5 py-2.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md">
              Track in Candidate Portal
            </Link>
            <Link href={base} className="px-5 py-2.5 rounded-DEFAULT bg-surface text-on-surface border border-outline-variant font-label text-label-md">
              Browse More Jobs
            </Link>
          </div>
        </div>
      ) : (
        <form
          ref={formRef}
          // Submitting through onSubmit (not the action prop) keeps the fields filled when the server returns an error.
          onSubmit={(e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            startTransition(() => action(data));
          }}
          onChange={() => {
            measure();
            save("auto");
          }}
          className="p-8 rounded-lg bg-surface border border-outline-variant flex flex-col gap-8"
        >
          <input type="hidden" name="slug" value={slug} />
          <section className="flex flex-col gap-4">
            <h2 className={h2}>1. Candidate &amp; Contact Information</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className={label}>Full name</span>
                <input name="name" type="text" required maxLength={120} autoComplete="name" defaultValue={profile?.fullName ?? ""} className={input} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={label}>Email</span>
                <input name="email" type="email" required maxLength={160} autoComplete="email" defaultValue={profile?.email ?? ""} className={input} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={label}>Mobile number</span>
                <input name="phone" type="tel" required maxLength={40} autoComplete="tel" defaultValue={profile?.phone ?? ""} className={input} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={label}>Preferred location</span>
                <input name="location" type="text" required maxLength={120} defaultValue={profile?.location ?? ""} className={input} />
              </label>
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <h2 className={h2}>2. Experience, Compensation &amp; Resume</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className={label}>Total experience</span>
                <input name="experienceYears" type="number" required min={0} max={60} step={0.5} defaultValue={profile?.experienceYears ?? ""} className={input} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={label}>Expected CTC (INR)</span>
                <input name="expectedCtc" type="text" required maxLength={60} defaultValue={profile?.expectedCtc ?? ""} className={input} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={label}>Notice period</span>
                <select name="noticePeriodDays" defaultValue={String(profile?.noticePeriodDays ?? "30")} className={input}>
                  {NOTICE.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="flex flex-col gap-1.5">
                <span className={label}>LinkedIn URL</span>
                <input name="linkedinUrl" type="url" maxLength={300} pattern="https://.*" defaultValue={profile?.linkedinUrl ?? ""} className={input} />
              </label>
              <label className="flex flex-col gap-1.5">
                <span className={label}>Resume (PDF/DOCX, max 3MB)</span>
                <input
                  name="cv"
                  type="file"
                  required
                  accept=".pdf,.docx"
                  className="block w-full text-body-sm text-on-surface-variant file:mr-4 file:py-2 file:px-4 file:rounded-DEFAULT file:border file:border-outline-variant file:bg-surface-container-low file:text-on-surface file:font-label file:text-label-md"
                />
              </label>
            </div>
          </section>

          {questions.length > 0 && (
            <section className="flex flex-col gap-4">
              <h2 className={h2}>3. Role-Specific Screening Questions</h2>
              {questions.map((q) => (
                <label key={q.id} className="flex flex-col gap-1.5">
                  <span className={label}>{q.question}</span>
                  {q.kind === "yesno" ? (
                    <select name={`q:${q.id}`} required={q.required} defaultValue="" className={input}>
                      <option value="" disabled>
                        Select
                      </option>
                      <option>Yes</option>
                      <option>No</option>
                    </select>
                  ) : q.kind === "number" ? (
                    <input name={`q:${q.id}`} type="number" step="any" required={q.required} className={input} />
                  ) : (
                    <textarea name={`q:${q.id}`} rows={3} required={q.required} maxLength={2000} className={input} />
                  )}
                </label>
              ))}
            </section>
          )}

          <section className="flex flex-col gap-4 pt-4 border-t border-outline-variant">
            <label className="flex items-center gap-3 cursor-pointer">
              <input name="consent" type="checkbox" required className="rounded-sm border-outline-variant text-primary focus:ring-primary" />
              <span className="font-body text-body-sm text-on-surface">I consent to MIYO Global processing my personal data for recruitment evaluation under the Privacy &amp; Cookie Policy.</span>
            </label>
            {state?.ok === false && (
              <p role="alert" className="p-3 rounded-DEFAULT bg-error-container text-on-error-container font-body text-body-sm">
                {state.error}
              </p>
            )}
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button type="button" onClick={() => save("saved")} className="px-5 py-2.5 rounded-DEFAULT bg-surface text-on-surface border border-outline-variant font-label text-label-md hover:bg-surface-container-low">
                {draft === "saved" ? "Draft Saved" : "Save Draft"}
              </button>
              <button type="submit" disabled={pending} className="px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60">
                Submit Application
              </button>
            </div>
          </section>
        </form>
      )}
    </>
  );
}
