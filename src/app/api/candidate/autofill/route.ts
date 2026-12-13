import { MAX_RESUME_BYTES, RESUME_ERROR, resumeBytesOk } from "@/lib/resume";
import { currentCandidateId, portalEnabled } from "@/server/candidates";
import {
  AutofillError,
  autofillEnabled,
  cvText,
  extractProfile,
} from "@/server/cv-parse";
import { allow, sameOrigin, tooLarge } from "@/server/request";

export const maxDuration = 60;

const json = (data: object, status = 200) => Response.json(data, { status });
const MESSAGES: Record<string, [string, number]> = {
  not_configured: [
    "Autofill is not available right now. Please fill in the form.",
    503,
  ],
  no_text: [
    "We couldn't read text from this file (it may be a scanned image). Please fill in the form.",
    422,
  ],
  bad_key: [
    "Autofill is not available right now. Please fill in the form.",
    503,
  ],
  upstream: [
    "Autofill didn't work this time. Please try again or fill in the form.",
    502,
  ],
};

/** Reads a CV the signed-in candidate uploads and returns suggested profile values. Nothing is saved here. */
export async function POST(req: Request) {
  if (!portalEnabled() || !autofillEnabled())
    return json({ error: MESSAGES.not_configured[0] }, 404);
  if (!sameOrigin(req)) return json({ error: "Forbidden" }, 403);
  const id = await currentCandidateId();
  if (!id) return json({ error: "Please sign in first." }, 401);
  if (tooLarge(req, MAX_RESUME_BYTES + 64 * 1024))
    return json({ error: RESUME_ERROR }, 413);
  if (!(await allow(`autofill:${id}`, 10, 60 * 60 * 1000)))
    return json(
      {
        error:
          "Too many tries. Please fill in the form or try again in an hour.",
      },
      429,
    );

  const form = await req.formData().catch(() => null);
  const cv = form?.get("cv");
  if (!(cv instanceof File) || cv.size === 0)
    return json({ error: "Choose your CV first." }, 422);
  const bytes = new Uint8Array(await cv.arrayBuffer());
  if (!resumeBytesOk(bytes, cv.name))
    return json({ error: "Upload a PDF or DOCX file under 3 MB." }, 422);

  try {
    const text = await cvText(bytes, cv.name).catch(() => "");
    const fields = await extractProfile(text);
    return json({ fields });
  } catch (e) {
    const [message, status] =
      MESSAGES[e instanceof AutofillError ? e.message : "upstream"] ??
      MESSAGES.upstream;
    if (!(e instanceof AutofillError)) console.error("cv-autofill: failed", e);
    return json({ error: message }, status);
  }
}
