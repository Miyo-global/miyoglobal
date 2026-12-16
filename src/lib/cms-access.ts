// Each host has its own short list of people who can sign in. Both sign in only by an emailed code or link.
// The CMS host (cms.) edits Site content; the Studio host (adm.) runs the blog.
export const CMS_EMAILS = ["tarun@miyoglobal.com", "kalyan@miyoglobal.com"];
export const STUDIO_EMAILS = ["socialmedia@miyoglobal.com"];

const clean = (email: unknown) => String(email ?? "").trim().toLowerCase();

export function canSignIn(onCms: boolean, email: unknown): boolean {
  return (onCms ? CMS_EMAILS : STUDIO_EMAILS).includes(clean(email));
}

// Sign-in by emailed code or link, plus reading and ending the session. No passwords, no Google, no sign-up form.
const AUTH_PATHS = new Set(["/email-otp/send-verification-otp", "/sign-in/email-otp", "/sign-in/magic-link", "/magic-link/verify", "/get-session", "/sign-out"]);

export function authPathAllowed(path: string): boolean {
  return AUTH_PATHS.has(path);
}

// better-auth builds the link on its base URL. The session cookie must land on the host the person signs in to,
// and relative callbacks would resolve against the base URL, so point everything at that host.
export function signInLink(url: string, hostUrl: string): string {
  const link = new URL(url);
  const host = new URL(hostUrl);
  link.protocol = host.protocol;
  link.host = host.host;
  link.searchParams.set("callbackURL", `${host.origin}/`);
  link.searchParams.set("newUserCallbackURL", `${host.origin}/`);
  link.searchParams.set("errorCallbackURL", `${host.origin}/login?error=link`);
  return link.toString();
}
