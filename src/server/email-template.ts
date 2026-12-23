import { EMAIL } from "../lib/brand";

// Branded HTML email layout. Table-based with inline styles so it renders the
// same in Gmail, Outlook and Apple Mail. Every caller also sends a text body.

const { navy: NAVY, gold: GOLD, ink: INK, muted: MUTED } = EMAIL;
const FONT =
  "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

export const esc = (s: string) =>
  s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

export type BrandedEmail = {
  /** Absolute site origin, used for the logo and footer links. */
  origin: string;
  /** Hidden inbox preview line. */
  preheader: string;
  heading: string;
  /** Plain paragraphs (escaped). */
  paragraphs: string[];
  /** Large one-time code shown in a box. */
  code?: string;
  /** Small line under the code, e.g. how long it lasts (escaped). */
  codeNote?: string;
  button?: { label: string; url: string };
  /** Small print under the button (escaped). */
  note?: string;
  /** Key/value rows, e.g. application details. */
  facts?: [string, string][];
  /** Highlighted safety box, e.g. "Didn't ask for this?" (escaped). */
  alert?: string;
  /** Footer line saying why this address got the email (escaped). */
  reason?: string;
};

export function brandedEmailHtml(m: BrandedEmail): string {
  const origin = m.origin.replace(/\/$/, "");
  const p = (t: string) =>
    `<p style="margin:0 0 16px;font:400 15px/1.6 ${FONT};color:${INK};">${esc(t)}</p>`;
  const code = m.code
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:8px 0 24px;"><tr><td align="center" style="background:${EMAIL.codeBg};border:1px solid ${EMAIL.codeLine};border-radius:10px;padding:20px 12px;">
<div style="font:600 12px/1 ${FONT};letter-spacing:.12em;text-transform:uppercase;color:${MUTED};margin-bottom:10px;">Your sign-in code</div>
<div style="font:700 38px/1.1 'SFMono-Regular',Consolas,'Liberation Mono',Menlo,monospace;letter-spacing:.3em;padding-left:.3em;color:${NAVY};">${esc(m.code)}</div>
${m.codeNote ? `<div style="font:500 13px/1.4 ${FONT};color:${MUTED};margin-top:12px;">${esc(m.codeNote)}</div>` : ""}
</td></tr></table>`
    : "";
  const facts = m.facts?.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:4px 0 24px;border:1px solid ${EMAIL.line};border-radius:10px;border-collapse:separate;">${m.facts
        .map(
          ([k, v], i) =>
            `<tr><td style="padding:12px 16px;font:400 13px/1.4 ${FONT};color:${MUTED};${i ? `border-top:1px solid ${EMAIL.line};` : ""}width:40%;">${esc(k)}</td><td style="padding:12px 16px;font:600 14px/1.4 ${FONT};color:${INK};${i ? `border-top:1px solid ${EMAIL.line};` : ""}">${esc(v)}</td></tr>`,
        )
        .join("")}</table>`
    : "";
  const button = m.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 20px;"><tr><td align="center" bgcolor="${NAVY}" style="border-radius:8px;">
<a href="${esc(m.button.url)}" target="_blank" style="display:inline-block;padding:14px 32px;font:600 15px/1 ${FONT};color:${EMAIL.card};text-decoration:none;border-radius:8px;border-bottom:3px solid ${GOLD};">${esc(m.button.label)}</a>
</td></tr></table>`
    : "";
  const note = m.note
    ? `<p style="margin:0;font:400 13px/1.6 ${FONT};color:${MUTED};text-align:center;">${esc(m.note)}</p>`
    : "";
  const alert = m.alert
    ? `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="margin:0 0 8px;"><tr><td style="background:${EMAIL.footer};border-left:3px solid ${GOLD};border-radius:6px;padding:14px 16px;font:400 13px/1.6 ${FONT};color:${INK};">${esc(m.alert)}</td></tr></table>`
    : "";
  const reason = m.reason ?? "You are receiving this because this address was used to sign in to MIYO Global.";
  const year = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><meta name="supported-color-schemes" content="light"><title>${esc(m.heading)}</title></head>
<body style="margin:0;padding:0;background:${EMAIL.page};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${esc(m.preheader)}</div>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="background:${EMAIL.page};"><tr><td align="center" style="padding:32px 12px;">
<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%" style="max-width:560px;background:${EMAIL.card};border-radius:14px;overflow:hidden;box-shadow:0 1px 3px rgba(11,25,47,.08);">
<tr><td style="background:${NAVY};padding:22px 32px;border-bottom:3px solid ${GOLD};">
<a href="${esc(origin)}/" target="_blank" style="text-decoration:none;"><img src="${esc(origin)}/images/logo-web.png" width="89" height="48" alt="MIYO Global" style="display:block;border:0;height:48px;width:89px;"></a>
</td></tr>
<tr><td style="padding:36px 32px 28px;">
<h1 style="margin:0 0 18px;font:700 22px/1.3 ${FONT};color:${NAVY};">${esc(m.heading)}</h1>
${m.paragraphs.map(p).join("\n")}
${code}${facts}${button}${note}${alert}
</td></tr>
<tr><td style="background:${EMAIL.footer};border-top:1px solid ${EMAIL.line};padding:20px 32px;">
<p style="margin:0 0 6px;font:600 13px/1.5 ${FONT};color:${NAVY};">MIYO Global</p>
<p style="margin:0;font:400 12px/1.6 ${FONT};color:${MUTED};">${esc(reason)}<br>
<a href="${esc(origin)}/privacy-policy" style="color:${MUTED};text-decoration:underline;">Privacy policy</a> &nbsp;·&nbsp; <a href="${esc(origin)}/contact" style="color:${MUTED};text-decoration:underline;">Contact us</a><br>© ${year} MIYO Global</p>
</td></tr>
</table>
</td></tr></table>
</body></html>`;
}
