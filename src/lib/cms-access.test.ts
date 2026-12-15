import { describe, expect, it } from "vitest";
import { authPathAllowed, cmsLink, isCmsEmail } from "./cms-access";

describe("cms access", () => {
  it("allows only the two CMS emails, any case", () => {
    expect(isCmsEmail("tarun@miyoglobal.com")).toBe(true);
    expect(isCmsEmail(" Kalyan@MiyoGlobal.com ")).toBe(true);
    expect(isCmsEmail("tarun@myglobal.com")).toBe(false);
    expect(isCmsEmail("someone@miyoglobal.com")).toBe(false);
    expect(isCmsEmail(undefined)).toBe(false);
  });

  it("CMS host signs in by code or link only", () => {
    for (const p of ["/email-otp/send-verification-otp", "/sign-in/email-otp", "/sign-in/magic-link", "/magic-link/verify", "/get-session", "/sign-out"])
      expect(authPathAllowed(true, p)).toBe(true);
    for (const p of ["/sign-in/email", "/sign-in/social", "/callback/google", "/change-password", "/sign-up/email", "/email-otp/reset-password"])
      expect(authPathAllowed(true, p)).toBe(false);
  });

  it("Studio host keeps password and Google, never code or link sign-in", () => {
    for (const p of ["/sign-in/email", "/sign-in/social", "/get-session", "/sign-out", "/change-password"]) expect(authPathAllowed(false, p)).toBe(true);
    for (const p of ["/email-otp/send-verification-otp", "/sign-in/email-otp", "/sign-in/magic-link", "/magic-link/verify"])
      expect(authPathAllowed(false, p)).toBe(false);
  });

  it("magic link opens on the CMS host and returns there", () => {
    const u = new URL(cmsLink("https://adm-staging.miyoglobal.com/api/auth/magic-link/verify?token=abc&callbackURL=%2F", "https://cms.miyoglobal.com"));
    expect(u.origin).toBe("https://cms.miyoglobal.com");
    expect(u.pathname).toBe("/api/auth/magic-link/verify");
    expect(u.searchParams.get("token")).toBe("abc");
    expect(u.searchParams.get("callbackURL")).toBe("https://cms.miyoglobal.com/");
    expect(u.searchParams.get("errorCallbackURL")).toBe("https://cms.miyoglobal.com/login?error=link");
  });
});
