// Each host has its own short list of people who can sign in. Both sign in only by an emailed 6-digit code.
// The CMS host (cms.) edits Site content; the Studio host (adm.) runs the blog.
export const CMS_EMAILS = ["tarun@miyoglobal.com", "kalyan@miyoglobal.com"];
export const STUDIO_EMAILS = ["socialmedia@miyoglobal.com"];

const clean = (email: unknown) => String(email ?? "").trim().toLowerCase();

export function canSignIn(onCms: boolean, email: unknown): boolean {
  return (onCms ? CMS_EMAILS : STUDIO_EMAILS).includes(clean(email));
}

// Sign-in by emailed code, plus reading and ending the session. No passwords, no links, no Google, no sign-up form.
const AUTH_PATHS = new Set(["/email-otp/send-verification-otp", "/sign-in/email-otp", "/get-session", "/sign-out"]);

export function authPathAllowed(path: string): boolean {
  return AUTH_PATHS.has(path);
}
