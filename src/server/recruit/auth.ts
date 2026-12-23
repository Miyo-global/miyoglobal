import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { emailOTP, twoFactor } from "better-auth/plugins";
import { SITE_URL } from "@/lib/seo";
import { db } from "../db";
import { recAccounts, recSessions, recTwoFactors, recUsers, recVerifications } from "../db/recruit-schema";
import { assertRecruitOpen } from "./env";

export const CODE_MINUTES = 10;

/**
 * The recruitment sign-in. Separate from Studio's (src/server/auth.ts): own tables, own cookie, no shared users.
 * It has no HTTP endpoint. Only identity.ts calls it, on the server, after its own limits and checks.
 */
function build() {
  assertRecruitOpen();
  return betterAuth({
    appName: "MIYO Global",
    baseURL: SITE_URL,
    basePath: "/api/recruit-auth",
    secret: process.env.BETTER_AUTH_SECRET,
    trustedOrigins: [SITE_URL],
    telemetry: { enabled: false },
    logger: { level: "error" },
    database: drizzleAdapter(db, {
      provider: "pg",
      transaction: true,
      schema: { user: recUsers, session: recSessions, account: recAccounts, verification: recVerifications, twoFactor: recTwoFactors },
    }),
    session: { expiresIn: 7 * 86_400, updateAge: 86_400, cookieCache: { enabled: false } },
    rateLimit: { enabled: false },
    advanced: {
      cookiePrefix: "miyo-recruit",
      useSecureCookies: SITE_URL.startsWith("https://"),
      defaultCookieAttributes: { httpOnly: true, sameSite: "lax", path: "/" },
      ipAddress: { ipAddressHeaders: ["x-forwarded-for", "x-real-ip"] },
    },
    plugins: [
      twoFactor({ issuer: "MIYO Desk (staging)", allowPasswordless: true }),
      emailOTP({ otpLength: 6, expiresIn: CODE_MINUTES * 60, allowedAttempts: 5, storeOTP: "hashed", sendVerificationOTP: async () => {} }),
      nextCookies(),
    ],
  });
}

let instance: ReturnType<typeof build> | undefined;
export const recruitAuth = () => (instance ??= build());
