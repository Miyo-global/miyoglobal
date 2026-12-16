import { describe, expect, it } from "vitest";
import { authPathAllowed, canSignIn } from "./cms-access";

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

  it("both hosts sign in by code only", () => {
    for (const p of ["/email-otp/send-verification-otp", "/sign-in/email-otp", "/get-session", "/sign-out"])
      expect(authPathAllowed(p)).toBe(true);
    for (const p of ["/sign-in/email", "/sign-in/social", "/callback/google", "/change-password", "/sign-up/email", "/email-otp/reset-password", "/reset-password", "/sign-in/magic-link", "/magic-link/verify"])
      expect(authPathAllowed(p)).toBe(false);
  });
});
