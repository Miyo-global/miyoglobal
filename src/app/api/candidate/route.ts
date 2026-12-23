import { MAX_RESUME_BYTES } from "@/lib/resume";
import { submitApplication } from "@/server/recruit/applications";
import { readUpload } from "@/server/recruit/documents";
import { AppError } from "@/server/recruit/errors";
import { clean, requireActor } from "@/server/recruit/web";
import { sameOrigin, tooLarge } from "@/server/request";

const json = (data: object, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

/** /apply: an application for one open role, or a CV for future roles. Only a signed-in candidate can send one. */
export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, error: "Forbidden" }, 403);
  if (tooLarge(req, MAX_RESUME_BYTES + 64 * 1024)) return json({ ok: false, error: "Your CV must be smaller than 3MB." }, 413);
  try {
    const actor = await requireActor();
    const form = await req.formData().catch(() => null);
    if (!form) return json({ ok: false, error: "Invalid request" }, 400);
    const fields = Object.fromEntries([...form.entries()].flatMap(([k, v]) => (typeof v === "string" ? [[k, clean(v)]] : [])));
    const r = await submitApplication(actor, fields, await readUpload(form.get("cv")));
    return json({ ok: true, ref: r.ref, id: r.id });
  } catch (e) {
    if (e instanceof AppError) return json({ ok: false, error: e.message, code: e.code }, e.status);
    console.error("application: could not save", e instanceof Error ? e.name : "unknown");
    return json({ ok: false, error: "We could not save your application just now. Nothing was sent. Try again." }, 500);
  }
}
