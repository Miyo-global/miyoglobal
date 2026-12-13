import { z } from "zod";
import { MAX_RESUME_BYTES, RESUME_MIME, resumeOk } from "@/lib/resume";
import {
  createReferral,
  currentCandidateId,
  portalEnabled,
} from "@/server/candidates";
import { getBoard } from "@/server/job-board";
import { formsLive } from "@/server/forms";
import { fetchJobs } from "@/server/jobs";
import { allow, clientIp, sameOrigin, tooLarge } from "@/server/request";

const text = (max: number) => z.string().trim().max(max);

const body = z.strictObject({
  referrerName: text(120).min(1),
  referrerContact: z.email().max(160),
  referrerPhone: text(20).min(7),
  candidateName: text(120).min(1),
  candidateEmail: z.email().max(160),
  candidatePhone: text(20).min(7),
  jobApplied: text(200),
  jobId: text(80).min(1),
  jobDescription: text(5000),
  // Old clients still send this; ignored, the server looks it up by jobId.
  hmEmail: text(160).optional(),
  resumeBase64: z
    .string()
    .min(1)
    .max(Math.ceil((MAX_RESUME_BYTES * 4) / 3) + 8),
  resumeMimeType: z.enum(RESUME_MIME),
  resumeFileName: text(200).min(1),
  website: z.string().max(200).default(""),
});

const json = (data: object, status = 200) => Response.json(data, { status });

export async function POST(req: Request) {
  if (!sameOrigin(req))
    return json({ status: "error", message: "Forbidden" }, 403);
  const referrerId = portalEnabled() ? await currentCandidateId() : null;
  if (portalEnabled() && !referrerId)
    return json({ status: "error", message: "Please sign in first." }, 401);

  if (tooLarge(req, 4_400_000))
    return json(
      { status: "error", message: "Resume must be a PDF or DOCX under 3MB" },
      413,
    );
  const live = formsLive();
  if (live && !(await allow(`referral:${clientIp(req)}`, 5, 10 * 60 * 1000))) {
    return json(
      {
        status: "error",
        message: "Too many submissions, please try again later",
      },
      429,
    );
  }

  const raw = await req.json().catch(() => null);
  const parsed = body.safeParse(raw);
  if (!parsed.success)
    return json(
      { status: "error", message: "Please check the form and try again" },
      422,
    );
  const { website, hmEmail: _ignored, ...fields } = parsed.data;
  if (website) return json({ status: "success" });
  if (!resumeOk(fields.resumeBase64, fields.resumeFileName)) {
    return json(
      { status: "error", message: "Resume must be a PDF or DOCX under 3MB" },
      422,
    );
  }
  // Candidate portal: the referral is kept on the referrer's account (My Referrals).
  const store = async () => {
    const { jobs } = await getBoard();
    const job = jobs.find(
      (j) => j.ref === fields.jobId || j.id === fields.jobId,
    );
    if (!job || !referrerId) return job ? true : null;
    return createReferral({
      referrerId,
      candidate: {
        name: fields.candidateName,
        email: fields.candidateEmail,
        phone: fields.candidatePhone,
      },
      job: { ref: job.ref, title: job.title },
      cv: {
        fileName: fields.resumeFileName,
        mimeType: fields.resumeMimeType,
        bytes: Buffer.from(fields.resumeBase64, "base64"),
      },
    })
      .then(() => true)
      .catch(() => false);
  };
  // Staging: stored on the account only; no sheet write, upload or email.
  if (referrerId && !live) {
    const ok = await store();
    if (ok === null)
      return json(
        { status: "error", message: "This role is no longer open." },
        410,
      );
    if (!ok)
      return json(
        { status: "error", message: "Could not submit right now" },
        502,
      );
    return json({ status: "success", mode: "portal" });
  }

  // Staging without the portal: everything above ran, nothing below (sheet write, upload, email) does.
  if (!live) return json({ status: "success", mode: "dry-run" });

  const endpoint = process.env.REFERRAL_SCRIPT_URL;
  const secret = process.env.REFERRAL_SCRIPT_SECRET;
  if (!endpoint || !secret) {
    console.error(
      "referral: REFERRAL_SCRIPT_URL or REFERRAL_SCRIPT_SECRET is not set",
    );
    return json(
      { status: "error", message: "Referrals are temporarily unavailable" },
      503,
    );
  }

  const jobs = await fetchJobs();
  const hmEmail = jobs.ok
    ? String(
        jobs.data.jobs?.find((j) => String(j.jobId) === fields.jobId)
          ?.hmEmail ?? "",
      )
    : "";
  const payload = { ...fields, hmEmail };
  const upstream = await fetch(endpoint, {
    method: "POST",
    body: JSON.stringify({ ...payload, secret }),
    signal: AbortSignal.timeout(25000),
  }).catch(() => null);
  const data = upstream?.ok ? await upstream.json().catch(() => null) : null;
  if (data?.status !== "success") {
    console.error(
      "referral: upstream rejected the submission",
      upstream?.status,
      data?.message,
    );
    return json(
      { status: "error", message: "Could not submit right now" },
      502,
    );
  }
  // Production with the portal: HR has it via the sheet; keep a copy on the referrer's account too.
  if (referrerId) {
    if (!(await store()))
      console.error(
        "referral: sent to the sheet but not stored on the account",
      );
    return json({ status: "success", mode: "portal" });
  }
  return json({ status: "success" });
}
