import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { emailOTP, magicLink } from "better-auth/plugins";
import { authPathAllowed, canSignIn, signInLink } from "@/lib/cms-access";
import { ADMIN_URL, CMS_HOST, CMS_URL, normalizeHost } from "@/lib/hosts";
import { SITE_URL } from "@/lib/seo";
import { db } from "./db";
import { brandedEmailHtml } from "./email-template";
import { sendMail } from "./mail";
import * as schema from "./db/schema";

function onCmsHost(headers: Headers | undefined): boolean {
  return normalizeHost(headers?.get("host") ?? "") === CMS_HOST;
}

/** One email with both: the link signs in on any device, the code is for typing on the open page. */
async function sendSignIn(email: string, url: string, cms: boolean) {
  const app = cms ? "MIYO CMS" : "MIYO Studio";
  const link = signInLink(url, cms ? CMS_URL : ADMIN_URL);
  const code = await getAuth().api.createVerificationOTP({ body: { email, type: "sign-in" } });
  await sendMail({
    to: email,
    subject: `${code} is your ${app} sign-in code`,
    text: `Sign in to the ${app} with this link:\n\n${link}\n\nOr type this code on the sign-in page: ${code}\n\nThe link and code work once and expire in 10 minutes. If you did not try to sign in, ignore this email.`,
    html: brandedEmailHtml({
      origin: SITE_URL,
      preheader: `Your sign-in code is ${code}. It expires in 10 minutes.`,
      heading: `Sign in to the ${app}`,
      paragraphs: ["Use the button, or type the code on the sign-in page."],
      code,
      button: { label: `Sign in to the ${cms ? "CMS" : "Studio"}`, url: link },
      note: "The link and code work once and expire in 10 minutes. If you did not try to sign in, ignore this email.",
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
        "/sign-in/magic-link": { window: 600, max: 3 },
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
        // Only browser requests are limited; server code (sendSignIn making the code) calls without one.
        if (ctx.request && !authPathAllowed(ctx.path)) throw new APIError("NOT_FOUND");
        // A code only signs in someone listed for the host it is typed on.
        if (ctx.path === "/sign-in/email-otp" && !canSignIn(onCmsHost(ctx.headers), ctx.body?.email)) throw new APIError("BAD_REQUEST", { message: "Invalid OTP" });
      }),
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 600,
        allowedAttempts: 3,
        // The code goes out inside the sign-in link email (sendSignIn), so this send path emails nothing.
        sendVerificationOTP: async () => {},
      }),
      magicLink({
        expiresIn: 600,
        // Unknown emails get the same "sent" answer and no email, so the form does not reveal who has access.
        sendMagicLink: async ({ email, url }, ctx) => {
          const cms = onCmsHost(ctx?.headers);
          if (canSignIn(cms, email)) await sendSignIn(email, url, cms);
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
