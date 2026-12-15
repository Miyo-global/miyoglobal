// The CMS host is the only place Site content can be edited, and only these people can sign in there.
export const CMS_EMAILS = ["tarun@miyoglobal.com", "kalyan@miyoglobal.com"];

export function isCmsEmail(email: unknown): boolean {
  return CMS_EMAILS.includes(String(email ?? "").trim().toLowerCase());
}

// Sign-in by emailed code or link. These run only on the CMS host; the CMS host runs nothing else.
const CODE_PATHS = new Set(["/email-otp/send-verification-otp", "/sign-in/email-otp", "/sign-in/magic-link", "/magic-link/verify"]);
const SESSION_PATHS = new Set(["/get-session", "/sign-out"]);

export function authPathAllowed(onCms: boolean, path: string): boolean {
  return onCms ? CODE_PATHS.has(path) || SESSION_PATHS.has(path) : !CODE_PATHS.has(path);
}

// better-auth builds the link on its base URL (the Studio host). The session cookie must land on the CMS host,
// and relative callbacks would resolve against the Studio host, so point everything at the CMS.
export function cmsLink(url: string, cmsUrl: string): string {
  const link = new URL(url);
  const cms = new URL(cmsUrl);
  link.protocol = cms.protocol;
  link.host = cms.host;
  link.searchParams.set("callbackURL", `${cms.origin}/`);
  link.searchParams.set("newUserCallbackURL", `${cms.origin}/`);
  link.searchParams.set("errorCallbackURL", `${cms.origin}/login?error=link`);
  return link.toString();
}
