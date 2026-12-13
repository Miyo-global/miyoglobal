"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { RESUME_ERROR, resumeBytesOk } from "@/lib/resume";
import { createApplication, currentCandidateId } from "@/server/candidates";
import { formsLive } from "@/server/forms";
import { emailApplicationToHr } from "@/server/hr";
import { getJob } from "@/server/job-board";
import { sameOrigin } from "@/server/request";

export type ApplyState =
  | { ok: true; code: string | null }
  | { ok: false; error: string }
  | null;

const fields = z.object({
  slug: z.string().min(1).max(200),
  name: z.string().trim().min(1).max(120),
  email: z.email().max(160),
  phone: z.string().trim().min(5).max(40),
  location: z.string().trim().min(1).max(120),
  experienceYears: z.coerce.number().min(0).max(60),
  expectedCtc: z.string().trim().min(1).max(60),
  noticePeriodDays: z.coerce
    .number()
    .int()
    .refine((n) => [0, 30, 60, 90].includes(n)),
  linkedinUrl: z.union([
    z.literal(""),
    z.url({ protocol: /^https$/ }).max(300),
  ]),
  consent: z.literal("on"),
});

/** Validates the four-step form and stores the application with its CV on the signed-in candidate's account. */
export async function submitApplication(
  _prev: ApplyState,
  form: FormData,
): Promise<ApplyState> {
  if (!sameOrigin({ headers: await headers() }))
    return { ok: false, error: "Forbidden" };
  const candidateId = await currentCandidateId();
  if (!candidateId) return { ok: false, error: "Please sign in first." };
  const str = (k: string) =>
    typeof form.get(k) === "string" ? (form.get(k) as string) : "";
  const parsed = fields.safeParse(
    Object.fromEntries(
      [
        "slug",
        "name",
        "email",
        "phone",
        "location",
        "experienceYears",
        "expectedCtc",
        "noticePeriodDays",
        "linkedinUrl",
        "consent",
      ].map((k) => [k, str(k)]),
    ),
  );
  if (!parsed.success)
    return {
      ok: false,
      error:
        "Please complete every required field with valid details and give your consent.",
    };
  const d = parsed.data;

  const job = await getJob(d.slug);
  if (!job) return { ok: false, error: "This role is no longer open." };
  const cv = form.get("cv");
  const file = cv instanceof File && cv.size > 0 ? cv : null;
  if (!file)
    return {
      ok: false,
      error: "Please attach your resume (PDF or DOCX, up to 3 MB).",
    };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!resumeBytesOk(bytes, file.name))
    return { ok: false, error: RESUME_ERROR };

  const { slug: _slug, consent: _consent, ...details } = d;
  const r = await createApplication({
    candidateId,
    job: { ref: job.ref, title: job.title },
    details,
    cv: {
      fileName: file.name,
      mimeType: file.type || "application/octet-stream",
      bytes,
    },
  }).catch(() => null);
  if (!r)
    return {
      ok: false,
      error:
        "Could not send right now. Please email staffing@miyoglobal.com directly.",
    };
  if (!r.ok)
    return {
      ok: false,
      error:
        "You have already applied for this role. You can see it on your dashboard.",
    };
  // Production also sends it to the recruitment inbox; the stored copy stays on the candidate's dashboard either way.
  if (formsLive()) {
    const sent = await emailApplicationToHr({
      job: { ref: job.ref, title: job.title },
      name: d.name,
      email: d.email,
      phone: d.phone,
      location: d.location,
      code: r.code,
      extra: [
        ["Experience", `${d.experienceYears} years`],
        ["Notice period", `${d.noticePeriodDays} days`],
        ["Expected CTC", d.expectedCtc],
        ["LinkedIn", d.linkedinUrl || "-"],
      ],
      file: {
        name: file.name,
        mimeType: file.type || "application/octet-stream",
        bytes,
      },
    });
    if (!sent)
      console.error(
        "apply: stored application but the HR email failed",
        r.code,
      );
  }
  return { ok: true, code: r.code };
}
