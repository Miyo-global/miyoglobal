import { z } from "zod";
import { emailError, nameError, phoneError } from "@/lib/apply-validation";
import { MAX_RESUME_BYTES, RESUME_ERROR, resumeBytesOk } from "@/lib/resume";
import { formsLive } from "@/server/forms";
import { getBoard } from "@/server/job-board";
import { emailApplicationToHr } from "@/server/hr";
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

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, error: "Forbidden" }, 403);
  if (tooLarge(req, MAX_RESUME_BYTES + 64 * 1024))
    return json({ ok: false, error: RESUME_ERROR }, 413);
  const live = formsLive();
  const ip = clientIp(req);
  if (live && !(await allow(`candidate:${ip}`, 5, 10 * 60 * 1000))) {
    return json(
      {
        ok: false,
        error:
          "Too many submissions. Please try again later or email us directly.",
      },
      429,
    );
  }

  const form = await req.formData().catch(() => null);
  if (!form) return json({ ok: false, error: "Invalid request" }, 400);
  const fields = Object.fromEntries(
    [...form.entries()].filter(([, v]) => typeof v === "string"),
  );
  const parsed = body.safeParse(fields);
  if (!parsed.success)
    return json(
      {
        ok: false,
        error: "Please add your name, a valid email, and your consent.",
      },
      422,
    );
  const d = parsed.data;
  if (d.website) return json({ ok: true });
  // Same rules the form shows under each field.
  const bad = nameError(d.name) || emailError(d.email) || phoneError(d.phone);
  if (bad) return json({ ok: false, error: bad }, 422);

  const cv = form.get("cv");
  const file = cv instanceof File && cv.size > 0 ? cv : null;
  if (!file)
    return json(
      { ok: false, error: "Please attach your CV (PDF or DOCX, up to 3 MB)." },
      422,
    );
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!resumeBytesOk(bytes, file.name))
    return json({ ok: false, error: RESUME_ERROR }, 422);

  let job = null;
  if (d.kind === "apply") {
    const { jobs } = await getBoard();
    job =
      jobs.find((j) => j.ref === d.job || j.id === d.job || j.slug === d.job) ??
      null;
    if (!job)
      return json({ ok: false, error: "This role is no longer open." }, 410);
  }

  const toHr = () =>
    emailApplicationToHr({
      job,
      name: d.name,
      email: d.email,
      phone: d.phone,
      location: d.location,
      note: d.note,
      ip,
      file: { name: file.name, mimeType: file.type || "application/octet-stream", bytes },
    });

  // Staging: validated end to end, nothing sent, written or uploaded.
  if (!live) return json({ ok: true, mode: "dry-run" });
  if (job?.isSample)
    return json(
      { ok: false, error: "Sample roles cannot receive applications." },
      422,
    );
  if (!(await toHr()))
    return json(
      {
        ok: false,
        error:
          "Could not send right now. Please email staffing@miyoglobal.com directly.",
      },
      502,
    );
  return json({ ok: true });
}
