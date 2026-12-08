"use client";

import { startTransition, useActionState, useEffect } from "react";
import { saveProfile, type FormState } from "@/app/candidate/actions";
import { DOC_KIND, fmtDate, type PortalDocument, type Profile } from "@/lib/portal";
import { Notice } from "./ui";

const input = "px-3.5 py-2 rounded-DEFAULT bg-surface border border-outline-variant text-body-sm";
const label = "font-label text-label-md text-on-surface";
const section = "p-6 rounded-lg bg-surface border border-outline-variant flex flex-col gap-4";
const h2 = "font-headline text-title-lg text-on-surface pb-2 border-b border-outline-variant";

type F = { name: keyof Profile; label: string; type?: string; readOnly?: boolean; max?: number };
const PERSONAL: F[] = [
  { name: "fullName", label: "Full name", max: 120 },
  { name: "email", label: "Email", type: "email", readOnly: true },
  { name: "phone", label: "Phone", type: "tel", max: 40 },
  { name: "currentTitle", label: "Current designation", max: 120 },
  { name: "experienceYears", label: "Total experience", type: "number" },
  { name: "noticePeriodDays", label: "Notice period", type: "number" },
  { name: "location", label: "Current location", max: 120 },
  { name: "expectedCtc", label: "Expected salary", max: 60 },
  { name: "linkedinUrl", label: "LinkedIn URL", type: "url", max: 300 },
];
const EDUCATION: F[] = [
  { name: "qualification", label: "Highest qualification", max: 120 },
  { name: "university", label: "University", max: 160 },
  { name: "graduationYear", label: "Graduation year", type: "number" },
];
const NUM: Partial<Record<keyof Profile, { min: number; max: number; step?: number }>> = {
  experienceYears: { min: 0, max: 60, step: 0.5 },
  noticePeriodDays: { min: 0, max: 180 },
  graduationYear: { min: 1950, max: 2100 },
};

function Field({ f, profile }: { f: F; profile: Profile }) {
  const v = profile[f.name];
  return (
    <label className="flex flex-col gap-1.5">
      <span className={label}>{f.label}</span>
      <input name={f.name} type={f.type ?? "text"} readOnly={f.readOnly} maxLength={f.max} {...NUM[f.name]} defaultValue={v == null ? "" : String(v)} className={input} />
    </label>
  );
}

/** Stitch candidate_profile_documents form: details, education and skills, documents, one Save. */
export function ProfileForm({ profile, documents }: { profile: Profile; documents: PortalDocument[] }) {
  const [state, action, pending] = useActionState<FormState, FormData>(saveProfile, null);
  useEffect(() => {
    if (state) window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [state]);

  return (
    <>
      {state?.notice ? (
        <div role="status" className="p-4 rounded-DEFAULT bg-success-container border border-success text-on-success-container font-body text-body-sm">
          {state.notice}
        </div>
      ) : (
        <Notice state={state} />
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => action(data));
        }}
        className="flex flex-col gap-6"
      >
        <section className={section}>
          <h2 className={h2}>Personal &amp; Professional Details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {PERSONAL.map((f) => (
              <Field key={f.name} f={f} profile={profile} />
            ))}
          </div>
        </section>

        <section className={section}>
          <h2 className={h2}>Education &amp; Skills</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {EDUCATION.map((f) => (
              <Field key={f.name} f={f} profile={profile} />
            ))}
          </div>
          <label className="flex flex-col gap-1.5">
            <span className={label}>Technical &amp; functional skills</span>
            <input name="skills" type="text" maxLength={1000} defaultValue={profile.skills.join(", ")} className={input} />
          </label>
        </section>

        <section className={section}>
          <h2 className={h2}>Documents</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {documents.map((d) => (
              <div key={d.id} className="p-4 rounded-DEFAULT bg-surface-container-low border border-outline-variant flex items-center justify-between gap-3">
                <div>
                  <a href={`/candidate/documents/${encodeURIComponent(d.id)}`} className="font-label text-label-md text-on-surface hover:underline break-all">
                    {d.name}
                  </a>
                  <p className="font-body text-body-sm text-on-surface-variant">
                    {DOC_KIND[d.kind] ?? d.kind} · Uploaded {fmtDate(d.uploadedAt)}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm capitalize">{d.status}</span>
              </div>
            ))}
            <label className="p-4 rounded-DEFAULT border border-dashed border-outline-variant flex flex-col gap-1.5 cursor-pointer hover:border-primary">
              <span className="font-label text-label-md text-on-surface">Upload Cover Letter / Certificates</span>
              <input name="document" type="file" accept=".pdf,.docx" className="text-body-sm text-on-surface-variant" />
            </label>
          </div>
        </section>

        <div className="flex justify-end">
          <button type="submit" disabled={pending} className="px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60">
            Save Profile
          </button>
        </div>
      </form>
    </>
  );
}
