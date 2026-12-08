"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { z } from "zod";
import { RESUME_ERROR, resumeBytesOk } from "@/lib/resume";
import { screeningAnswer } from "@/lib/portal";
import { atsJob, atsUserError, candidateSession, needsSignIn, sendToAts } from "@/server/ats";
import { getJob } from "@/server/job-board";
import { sameOrigin } from "@/server/request";

export type ApplyState = { ok: true; code: string | null } | { ok: false; error: string } | null;

const fields = z.object({
  slug: z.string().min(1).max(200),
  name: z.string().trim().min(1).max(120),
  email: z.email().max(160),
  phone: z.string().trim().min(5).max(40),
  location: z.string().trim().min(1).max(120),
  experienceYears: z.coerce.number().min(0).max(60),
  expectedCtc: z.string().trim().min(1).max(60),
  noticePeriodDays: z.coerce.number().int().refine((n) => [0, 30, 60, 90].includes(n)),
  linkedinUrl: z.union([z.literal(""), z.url({ protocol: /^https$/ }).max(300)]),
  consent: z.literal("on"),
});

/** Validates the four-step form and forwards it to the ATS intake, attached to the signed-in candidate when there is one. */
export async function submitApplication(_prev: ApplyState, form: FormData): Promise<ApplyState> {
  if (!sameOrigin({ headers: await headers() })) return { ok: false, error: "Forbidden" };
  if (await needsSignIn()) return { ok: false, error: "Please sign in with Google first." };
  const str = (k: string) => (typeof form.get(k) === "string" ? (form.get(k) as string) : "");
  const parsed = fields.safeParse(Object.fromEntries(["slug", "name", "email", "phone", "location", "experienceYears", "expectedCtc", "noticePeriodDays", "linkedinUrl", "consent"].map((k) => [k, str(k)])));
  if (!parsed.success) return { ok: false, error: "Please complete every required field with valid details and give your consent." };
  const d = parsed.data;

  const job = await getJob(d.slug);
  if (!job) return { ok: false, error: "This role is no longer open." };
  const questions = (await atsJob(job.ref))?.screeningQuestions ?? [];
  const screeningAnswers: { id: string; answer: string }[] = [];
  for (const q of questions) {
    const answer = screeningAnswer(q, str(`q:${q.id}`));
    if (answer === null) return { ok: false, error: `Please answer: ${q.question}` };
    if (answer) screeningAnswers.push({ id: q.id, answer });
  }

  const cv = form.get("cv");
  const file = cv instanceof File && cv.size > 0 ? cv : null;
  if (!file) return { ok: false, error: "Please attach your resume (PDF or DOCX, up to 3 MB)." };
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!resumeBytesOk(bytes, file.name)) return { ok: false, error: RESUME_ERROR };

  const r = await sendToAts(
    {
      kind: "apply",
      submissionId: randomUUID(),
      candidate: {
        fullName: d.name,
        email: d.email,
        phone: d.phone,
        location: d.location,
        experienceYears: d.experienceYears,
        expectedCtc: d.expectedCtc,
        noticePeriodDays: d.noticePeriodDays,
        ...(d.linkedinUrl ? { linkedinUrl: d.linkedinUrl } : {}),
      },
      jobRef: job.ref,
      screeningAnswers,
      cv: { fileName: file.name.slice(0, 120), mimeType: file.type || "application/octet-stream", base64: Buffer.from(bytes).toString("base64") },
    },
    await candidateSession(),
  );
  if (r.ok) return { ok: true, code: r.applicationCode ?? null };
  return { ok: false, error: atsUserError(r) ?? "Could not send right now. Please email staffing@miyoglobal.com directly." };
}
