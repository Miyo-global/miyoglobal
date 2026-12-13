"use server";

import { headers } from "next/headers";
import type { ApplyState } from "@/app/(apply)/careers/[slug]/apply/actions";
import { createApplication, currentCandidateId, getDocument, latestCv, signedInProfile } from "@/server/candidates";
import { formsLive } from "@/server/forms";
import { emailApplicationToHr } from "@/server/hr";
import { getJob } from "@/server/job-board";
import { sameOrigin } from "@/server/request";
import { quickApplyMissing } from "./ready";

/** One-click apply: sends the saved profile and the latest CV on file for this role. */
export async function quickApply(_prev: ApplyState, form: FormData): Promise<ApplyState> {
  if (!sameOrigin({ headers: await headers() })) return { ok: false, error: "Forbidden" };
  const candidateId = await currentCandidateId();
  if (!candidateId) return { ok: false, error: "Please sign in first." };
  if (form.get("consent") !== "on") return { ok: false, error: "Please confirm your consent to apply." };
  const slug = typeof form.get("slug") === "string" ? (form.get("slug") as string) : "";
  const job = await getJob(slug);
  if (!job) return { ok: false, error: "This role is no longer open." };
  const [p, cv] = await Promise.all([signedInProfile(), latestCv(candidateId)]);
  if (!p || !cv || quickApplyMissing(p).length) return { ok: false, error: "Please complete your profile and upload a CV first." };

  const details = {
    name: p.fullName,
    email: p.email,
    phone: p.phone,
    location: p.location,
    experienceYears: p.experienceYears,
    expectedCtc: p.expectedCtc,
    noticePeriodDays: p.noticePeriodDays,
    linkedinUrl: p.linkedinUrl ?? "",
    currentTitle: p.currentTitle,
    oneClick: true,
  };
  const r = await createApplication({ candidateId, job: { ref: job.ref, title: job.title }, details, cv: { documentId: cv.id } }).catch(() => null);
  if (!r) return { ok: false, error: "Could not send right now. Please email staffing@miyoglobal.com directly." };
  if (!r.ok) return { ok: false, error: "You have already applied for this role. You can see it on your dashboard." };
  if (formsLive()) {
    const doc = await getDocument(candidateId, cv.id);
    const sent =
      doc &&
      (await emailApplicationToHr({
        job: { ref: job.ref, title: job.title },
        name: p.fullName,
        email: p.email,
        phone: p.phone ?? "",
        location: p.location ?? "",
        code: r.code,
        extra: [
          ["Experience", `${p.experienceYears} years`],
          ["Notice period", `${p.noticePeriodDays} days`],
          ["Expected CTC", p.expectedCtc ?? "-"],
          ["LinkedIn", p.linkedinUrl || "-"],
        ],
        file: { name: doc.fileName, mimeType: doc.mimeType, bytes: new Uint8Array(doc.data) },
      }));
    if (!sent) console.error("apply: stored application but the HR email failed", r.code);
  }
  return { ok: true, code: r.code };
}
