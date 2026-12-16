import { describe, expect, it } from "vitest";
import { authPathAllowed, canSignIn, signInLink } from "./cms-access";

describe("sign-in access", () => {
  it("CMS host lets in only the two CMS emails, any case", () => {
    expect(canSignIn(true, "tarun@miyoglobal.com")).toBe(true);
    expect(canSignIn(true, " Kalyan@MiyoGlobal.com ")).toBe(true);
    expect(canSignIn(true, "tarun@myglobal.com")).toBe(false);
    expect(canSignIn(true, "socialmedia@miyoglobal.com")).toBe(false);
    expect(canSignIn(true, undefined)).toBe(false);
  });

  it("Studio host lets in only the social media email", () => {
    expect(canSignIn(false, "socialmedia@miyoglobal.com")).toBe(true);
    expect(canSignIn(false, " SocialMedia@MiyoGlobal.com")).toBe(true);
    expect(canSignIn(false, "tarun@miyoglobal.com")).toBe(false);
    expect(canSignIn(false, "tarunchintakunta@gmail.com")).toBe(false);
  });

  it("both hosts sign in by code or link only", () => {
    for (const p of ["/email-otp/send-verification-otp", "/sign-in/email-otp", "/sign-in/magic-link", "/magic-link/verify", "/get-session", "/sign-out"])
      expect(authPathAllowed(p)).toBe(true);
    for (const p of ["/sign-in/email", "/sign-in/social", "/callback/google", "/change-password", "/sign-up/email", "/email-otp/reset-password", "/reset-password"])
      expect(authPathAllowed(p)).toBe(false);
  });

  it("the link opens on the host it was asked from and returns there", () => {
    const u = new URL(signInLink("https://adm.miyoglobal.com/api/auth/magic-link/verify?token=abc&callbackURL=%2F", "https://cms.miyoglobal.com"));
    expect(u.origin).toBe("https://cms.miyoglobal.com");
    expect(u.pathname).toBe("/api/auth/magic-link/verify");
    expect(u.searchParams.get("token")).toBe("abc");
    expect(u.searchParams.get("callbackURL")).toBe("https://cms.miyoglobal.com/");
    expect(u.searchParams.get("errorCallbackURL")).toBe("https://cms.miyoglobal.com/login?error=link");
  });
});
