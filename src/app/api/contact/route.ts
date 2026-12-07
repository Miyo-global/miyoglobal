import { z } from "zod";
import { formsLive } from "@/server/forms";
import { sendMail } from "@/server/mail";
import { allow, clientIp, sameOrigin, tooLarge } from "@/server/request";

const text = (max: number) => z.string().trim().max(max).default("");

// The general form sends name/email/company/phone/message. The request-talent brief adds the structured fields below.
const body = z.object({
  kind: z.enum(["general", "brief"]).default("general"),
  name: z.string().trim().min(1).max(120),
  email: z.email().max(160),
  company: text(160),
  phone: text(40),
  message: text(4000),
  role: text(200),
  hiringType: z.enum(["", "permanent", "contract", "executive-search", "managed-team", "gcc-build-out", "not-sure"]).default(""),
  headcount: text(40),
  location: z.enum(["", "india", "uae", "both"]).default(""),
  timeline: text(120),
  website: z.string().max(200).default(""),
});

const line = (s: string) => s.replace(/[\r\n]+/g, " ");
const json = (data: object, status = 200) => Response.json(data, { status });

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ ok: false, error: "Forbidden" }, 403);

  if (tooLarge(req, 64 * 1024)) return json({ ok: false, error: "Message is too large" }, 413);
  const live = formsLive();
  const ip = clientIp(req);
  if (live && !(await allow(`contact:${ip}`, 5, 10 * 60 * 1000))) {
    return json({ ok: false, error: "Too many requests. Please try again later or email us directly." }, 429);
  }

  const form = await req.formData().catch(() => null);
  if (!form) return json({ ok: false, error: "Invalid request" }, 400);
  const parsed = body.safeParse(Object.fromEntries(form));
  const brief = parsed.success && parsed.data.kind === "brief";
  // A general enquiry needs a message; a brief needs the role or capability instead.
  if (!parsed.success || (!brief && !parsed.data.message) || (brief && !parsed.data.role)) {
    return json({ ok: false, error: brief ? "Please add your name, a valid work email, and the role or capability you need." : "Please add your name, a valid work email, and a message." }, 422);
  }
  const d = parsed.data;
  if (d.website) return json({ ok: true });
  // Staging: validated, nothing sent or stored.
  if (!live) return json({ ok: true, mode: "dry-run" });

  const details = brief
    ? `Role or capability: ${line(d.role)}\nHiring type: ${d.hiringType || "-"}\nHeadcount: ${line(d.headcount) || "-"}\nLocation: ${d.location || "-"}\nTimeline: ${line(d.timeline) || "-"}\n\nNotes:\n${d.message || "-"}\n`
    : `Message:\n${d.message}\n`;
  const sent = await sendMail({
    to: process.env.CONTACT_TO_EMAIL ?? "staffing@miyoglobal.com",
    replyTo: { address: d.email, name: line(d.name) },
    subject: `${brief ? "Talent brief" : "Staffing enquiry"} from ${line(d.name)}${d.company ? ` (${line(d.company)})` : ""}`,
    text: `Name: ${line(d.name)}\nEmail: ${d.email}\nCompany: ${line(d.company)}\nPhone: ${line(d.phone)}\nIP: ${ip}\n\n${details}`,
  });
  if (!sent) return json({ ok: false, error: "Could not send right now. Please email staffing@miyoglobal.com directly." }, 502);
  return json({ ok: true });
}
