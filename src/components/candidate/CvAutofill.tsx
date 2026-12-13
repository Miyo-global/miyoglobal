"use client";

import { useRef, useState } from "react";
import type { Profile } from "@/lib/portal";
import { formatPhone, toExperience } from "@/lib/profile-options";
import type { CvAutofill } from "@/lib/profile-schema";
import { MAX_RESUME_BYTES } from "@/lib/resume";

export type { CvAutofill };

/** The saved profile with autofilled values laid over it (only fields the CV gave). */
export function mergeAutofill(p: Profile, f: CvAutofill): Profile {
  return {
    ...p,
    ...(f.fullName ? { fullName: f.fullName } : {}),
    ...(f.phone && f.phoneCountry
      ? { phone: formatPhone(f.phoneCountry, f.phone) }
      : {}),
    ...(f.currentTitle ? { currentTitle: f.currentTitle } : {}),
    ...(f.expYears != null
      ? { experienceYears: toExperience(f.expYears, f.expMonths ?? 0) }
      : {}),
    ...(f.noticePeriodDays != null
      ? { noticePeriodDays: f.noticePeriodDays }
      : {}),
    ...(f.location ? { location: f.location } : {}),
    ...(f.linkedinUrl ? { linkedinUrl: f.linkedinUrl } : {}),
    ...(f.qualification ? { qualification: f.qualification } : {}),
    ...(f.university ? { university: f.university } : {}),
    ...(f.graduationYear ? { graduationYear: f.graduationYear } : {}),
    ...(f.skills?.length
      ? { skills: [...new Set([...p.skills, ...f.skills])].slice(0, 30) }
      : {}),
  };
}

const count = (f: CvAutofill) =>
  Object.keys(f).filter((k) => k !== "phoneCountry" && k !== "expMonths")
    .length;

/** "Autofill from your CV": upload a PDF or DOCX, the server reads it, the form fills in for review. */
export function CvAutofillCard({
  onFilled,
}: {
  onFilled: (fields: CvAutofill, file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const run = async (file: File | undefined) => {
    if (!file) return;
    if (!/\.(pdf|docx)$/i.test(file.name) || file.size > MAX_RESUME_BYTES) {
      setMsg({ ok: false, text: "Choose a PDF or DOCX file under 3 MB." });
      return;
    }
    setBusy(true);
    setMsg(null);
    const body = new FormData();
    body.set("cv", file);
    const res = await fetch("/api/candidate/autofill", {
      method: "POST",
      body,
    }).catch(() => null);
    const data = res ? await res.json().catch(() => null) : null;
    setBusy(false);
    if (input.current) input.current.value = "";
    if (!res?.ok || !data?.fields) {
      setMsg({
        ok: false,
        text:
          data?.error ??
          "Autofill didn't work this time. Please try again or fill in the form.",
      });
      return;
    }
    const n = count(data.fields);
    if (!n) {
      setMsg({
        ok: false,
        text: "We couldn't find profile details in this CV. Please fill in the form.",
      });
      return;
    }
    onFilled(data.fields, file);
    setMsg({
      ok: true,
      text: `Filled ${n} field${n === 1 ? "" : "s"} from ${file.name}. Please check everything below, complete anything missing, then save. Your CV will be uploaded when you save.`,
    });
  };

  return (
    <div className="p-5 rounded-lg border border-accent/60 bg-surface flex flex-col sm:flex-row sm:items-center gap-4">
      <div className="flex-1 flex flex-col gap-1">
        <h2 className="font-headline text-title-md text-on-surface">
          Save time: autofill from your CV
        </h2>
        <p className="font-body text-body-sm text-on-surface-variant">
          Upload your CV (PDF or DOCX) and we&apos;ll fill in your details. You
          can review and edit everything before saving.
        </p>
        {msg ? (
          <p
            role={msg.ok ? "status" : "alert"}
            className={`font-body text-body-sm mt-1 ${msg.ok ? "text-on-surface" : "text-error"}`}
          >
            {msg.text}
          </p>
        ) : null}
      </div>
      <input
        ref={input}
        type="file"
        accept=".pdf,.docx"
        className="sr-only"
        id="cv-autofill"
        onChange={(e) => run(e.target.files?.[0])}
        disabled={busy}
      />
      <label
        htmlFor="cv-autofill"
        aria-disabled={busy}
        className={`shrink-0 inline-flex items-center justify-center px-5 py-2.5 rounded-DEFAULT bg-accent text-on-accent font-label text-label-lg cursor-pointer hover:opacity-90 ${busy ? "opacity-60 pointer-events-none" : ""}`}
      >
        {busy ? "Reading your CV…" : "Upload CV to autofill"}
      </label>
    </div>
  );
}
