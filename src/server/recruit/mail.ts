import { SITE_URL } from "@/lib/seo";
import { brandedEmailHtml, type BrandedEmail } from "../email-template";
import { mailAllowed } from "./env";

export type MailResult = "sent" | "blocked" | "failed";

/** Staging-only delivery: anything outside STAGING_EMAIL_ALLOWLIST is dropped before a provider is called. Never logs content. */
export async function sendRecruitMail(to: string, subject: string, body: Omit<BrandedEmail, "origin" | "reason">, text: string): Promise<MailResult> {
  if (!mailAllowed(to)) {
    console.warn("recruit mail: recipient is not on the staging allowlist");
    return "blocked";
  }
  const { ZEPTOMAIL_API_URL: url, ZEPTOMAIL_API_TOKEN: token, EMAIL_FROM_ADDRESS: from } = process.env;
  if (!url || !token || !from) {
    console.error("recruit mail: ZeptoMail is not configured");
    return "failed";
  }
  const html = brandedEmailHtml({ ...body, origin: SITE_URL, reason: "You are receiving this because this address was used on the MIYO Global staging site." });
  const res = await fetch(url, {
    method: "POST",
    headers: { Authorization: `Zoho-enczapikey ${token}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({ bounce_address: process.env.ZEPTOMAIL_BOUNCE_ADDRESS, from: { address: from, name: process.env.EMAIL_FROM_NAME }, to: [{ email_address: { address: to } }], subject: `[Staging] ${subject}`, textbody: text, htmlbody: html }),
    signal: AbortSignal.timeout(10_000),
  }).catch(() => null);
  if (!res?.ok) console.error("recruit mail: the provider rejected the message", res?.status);
  return res?.ok ? "sent" : "failed";
}
