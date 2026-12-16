import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { emailOTP } from "better-auth/plugins";
import { authPathAllowed, canSignIn } from "@/lib/cms-access";
import { formatIst } from "@/lib/ist";
import { ADMIN_URL, CMS_HOST, CMS_URL, normalizeHost } from "@/lib/hosts";
import { SITE_URL } from "@/lib/seo";
import { db } from "./db";
import { brandedEmailHtml } from "./email-template";
import { sendMail } from "./mail";
import * as schema from "./db/schema";

function onCmsHost(headers: Headers | undefined): boolean {
  return normalizeHost(headers?.get("host") ?? "") === CMS_HOST;
}

/** The sign-in code email. Sent only to someone listed for the host the code was asked on. */
async function sendCode(email: string, code: string, cms: boolean) {
  const app = cms ? "MIYO CMS" : "MIYO Studio";
  const host = new URL(cms ? CMS_URL : ADMIN_URL).host;
  const at = formatIst(new Date());
  await sendMail({
    to: email,
    subject: `${code} is your ${app} sign-in code`,
    text: `Your ${app} sign-in code is ${code}\n\nType it on the sign-in page at ${host}. It works once and expires in 10 minutes.\n\nRequested ${at}. If this was not you, ignore this email: no one can sign in without the code. Never share this code; MIYO Global will never ask you for it.`,
    html: brandedEmailHtml({
      origin: SITE_URL,
      preheader: `${code} is your ${app} sign-in code. It expires in 10 minutes.`,
      heading: `Your ${app} sign-in code`,
      paragraphs: [`Type this code on the sign-in page at ${host}.`],
      code,
      codeNote: "Works once · expires in 10 minutes",
      facts: [
        ["Signing in to", app],
        ["Email", email],
        ["Requested", at],
      ],
      alert: "Didn't ask for this? Ignore this email. No one can sign in without the code. Never share it: MIYO Global will never ask you for it.",
      reason: `You received this because someone asked to sign in to the ${app} with this address.`,
    }),
  });
}

function build() {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret && process.env.NODE_ENV === "production") throw new Error("BETTER_AUTH_SECRET is not set");
  const baseURL = process.env.BETTER_AUTH_URL ?? ADMIN_URL;

  return betterAuth({
    baseURL,
    trustedOrigins: [baseURL, ADMIN_URL, CMS_URL],
    secret,
    database: drizzleAdapter(db, { provider: "pg", schema }),
    databaseHooks: {
      user: {
        create: {
          // Accounts come only from a code or link sign-in, which reaches only the listed emails; they get full access.
          before: async (u) => ({ data: { ...u, name: u.name || u.email.split("@")[0], role: "admin" } }),
        },
      },
    },
    user: {
      additionalFields: {
        role: { type: "string", required: true, defaultValue: "editor", input: false },
      },
    },
    session: { expiresIn: 60 * 60 * 12, updateAge: 60 * 30 },
    rateLimit: {
      enabled: true,
      storage: "database",
      window: 60,
      max: 30,
      customRules: {
        "/email-otp/send-verification-otp": { window: 600, max: 3 },
        "/sign-in/email-otp": { window: 60, max: 5 },
      },
    },
    advanced: {
      useSecureCookies: baseURL.startsWith("https://"),
      cookiePrefix: "miyo-studio",
      ipAddress: { ipAddressHeaders: ["x-forwarded-for", "x-real-ip"] },
    },
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (!authPathAllowed(ctx.path)) throw new APIError("NOT_FOUND");
        // A code only signs in someone listed for the host it is typed on.
        if (ctx.path === "/sign-in/email-otp" && !canSignIn(onCmsHost(ctx.headers), ctx.body?.email)) throw new APIError("BAD_REQUEST", { message: "Invalid OTP" });
      }),
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 600,
        allowedAttempts: 3,
        // Unlisted emails get the same "sent" answer and no email, so the form does not reveal who has access.
        sendVerificationOTP: async ({ email, otp, type }, ctx) => {
          const cms = onCmsHost(ctx?.headers);
          if (type === "sign-in" && canSignIn(cms, email)) await sendCode(email, otp, cms);
        },
      }),
      nextCookies(),
    ],
  });
}

let instance: ReturnType<typeof build> | undefined;

export function getAuth() {
  return (instance ??= build());
}
