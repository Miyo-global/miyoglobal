import "server-only";
import { sendMail } from "./mail";

const line = (s: string) => s.replace(/[\r\n]+/g, " ");

/** Emails an application or CV to the recruitment inbox with the CV attached (production; staging never calls it). */
export async function emailApplicationToHr(a: {
  job: { ref: string; title: string } | null;
  name: string;
  email: string;
  phone: string;
  location: string;
  note?: string;
  /** Extra "Label: value" lines, e.g. experience and notice period. */
  extra?: [string, string][];
  code?: string;
  ip?: string;
  file: { name: string; mimeType: string; bytes: Uint8Array };
}): Promise<boolean> {
  const subject = a.job
    ? `Application: ${line(a.job.title)} (${a.job.ref}) from ${line(a.name)}`
    : `CV for future roles from ${line(a.name)}`;
  const rows: [string, string][] = [
    ["Name", a.name],
    ["Email", a.email],
    ["Phone", a.phone || "-"],
    ["Role", a.job ? `${a.job.title} (${a.job.ref})` : "Any suitable role"],
    ["Location", a.location || "-"],
    ...(a.extra ?? []),
    ...(a.code ? ([["Application ID", a.code]] as [string, string][]) : []),
    ...(a.ip ? ([["IP", a.ip]] as [string, string][]) : []),
  ];
  return sendMail({
    to: process.env.CONTACT_TO_EMAIL ?? "staffing@miyoglobal.com",
    replyTo: { address: a.email, name: line(a.name) },
    subject,
    text: `${rows.map(([k, v]) => `${k}: ${line(String(v))}`).join("\n")}\n\nNote:\n${a.note || "-"}\n`,
    attachments: [
      {
        name: a.file.name.slice(0, 120),
        mimeType: a.file.mimeType,
        base64: Buffer.from(a.file.bytes).toString("base64"),
      },
    ],
  }).catch(() => false);
}
