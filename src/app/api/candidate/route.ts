import { randomUUID } from "node:crypto";
import { z } from "zod";
import { MAX_RESUME_BYTES, RESUME_ERROR, resumeBytesOk } from "@/lib/resume";
import { atsLinked, atsUserError, needsSignIn, sendToAts } from "@/server/ats";
import { formsLive } from "@/server/forms";
import { getBoard } from "@/server/job-board";
import { sendMail } from "@/server/mail";
import { allow, clientIp, sameOrigin, tooLarge } from "@/server/request";

const text = (max: number) => z.string().trim().max(max).default("");

/** /apply: an application for one open role ("apply") or a CV for future roles ("register"). */
const body = z.object({
  kind: z.enum(["apply", "register"]),
  name: z.string().trim().min(1).max(120),
  email: z.email().max(160),
  phone: text(40),
  job: text(120),
  location: text(120),
  note: text(2000),
  consent: z.literal("yes"),
  website: z.string().max(200).default(""),
});

const json = (data: object, status = 200) => Response.json(data, { status });
const line = (s: string) => s.replace(/[\r\n]+/g, " ");

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, error: "Forbidden" }, 403);
  if (await needsSignIn()) return json({ ok: false, error: "Please sign in with Google first." }, 401);
  if (tooLarge(req, MAX_RESUME_BYTES + 64 * 1024)) return json({ ok: false, error: RESUME_ERROR }, 413);
  const live = formsLive();
  const ip = clientIp(req);
  if (live && !(await allow(`candidate:${ip}`, 5, 10 * 60 * 1000))) {
    return json({ ok: false, error: "Too many submissions. Please try again later or email us directly." }, 429);
  }

  const form = await req.formData().catch(() => null);
  if (!form) return json({ ok: false, error: "Invalid request" }, 400);
  const fields = Object.fromEntries([...form.entries()].filter(([, v]) => typeof v === "string"));
  const parsed = body.safeParse(fields);
  if (!parsed.success) return json({ ok: false, error: "Please add your name, a valid email, and your consent." }, 422);
  const d = parsed.data;
  if (d.website) return json({ ok: true });

  const cv = form.get("cv");
  const file = cv instanceof File && cv.size > 0 ? cv : null;
  if (!file) return json({ ok: false, error: "Please attach your CV (PDF or DOCX, up to 3 MB)." }, 422);
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!resumeBytesOk(bytes, file.name)) return json({ ok: false, error: RESUME_ERROR }, 422);

  let job = null;
  if (d.kind === "apply") {
    const { jobs } = await getBoard();
    job = jobs.find((j) => j.ref === d.job || j.id === d.job || j.slug === d.job) ?? null;
    if (!job) return json({ ok: false, error: "This role is no longer open." }, 410);
  }

  // Staging with the ATS linked: hand the submission to the ATS (it rate-limits and stores); no site DB row or email.
  if (atsLinked()) {
    const opt = (s: string) => s || undefined;
    const r = await sendToAts({
      kind: d.kind,
      submissionId: randomUUID(),
      candidate: { fullName: d.name, email: d.email, phone: opt(d.phone), location: opt(d.location), note: opt(d.note) },
      jobRef: job?.ref,
      cv: { fileName: file.name.slice(0, 120), mimeType: file.type || "application/octet-stream", base64: Buffer.from(bytes).toString("base64") },
    });
    if (r.ok) return json({ ok: true, mode: "ats" });
    const error = atsUserError(r);
    if (error) return json({ ok: false, error }, r.status);
    return json({ ok: false, error: "Could not send right now. Please email staffing@miyoglobal.com directly." }, 502);
  }

  // Staging: validated end to end, nothing sent, written or uploaded.
  if (!live) return json({ ok: true, mode: "dry-run" });
  if (job?.isSample) return json({ ok: false, error: "Sample roles cannot receive applications." }, 422);

  const subject = job ? `Application: ${line(job.title)} (${job.ref}) from ${line(d.name)}` : `CV for future roles from ${line(d.name)}`;
  const sent = await sendMail({
    to: process.env.CONTACT_TO_EMAIL ?? "staffing@miyoglobal.com",
    replyTo: { address: d.email, name: line(d.name) },
    subject,
    text: `Name: ${line(d.name)}\nEmail: ${d.email}\nPhone: ${line(d.phone) || "-"}\nRole: ${job ? `${line(job.title)} (${job.ref})` : "Any suitable role"}\nLocation: ${line(d.location) || "-"}\nIP: ${ip}\n\nNote:\n${d.note || "-"}\n`,
    attachments: [{ name: file.name.slice(0, 120), mimeType: file.type || "application/octet-stream", base64: Buffer.from(bytes).toString("base64") }],
  });
  if (!sent) return json({ ok: false, error: "Could not send right now. Please email staffing@miyoglobal.com directly." }, 502);
  return json({ ok: true });
}
