import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { emailOTP, magicLink } from "better-auth/plugins";
import { and, count, desc, eq, gt } from "drizzle-orm";
import { authPathAllowed, cmsLink, isCmsEmail } from "@/lib/cms-access";
import { ADMIN_URL, CMS_HOST, CMS_URL, normalizeHost } from "@/lib/hosts";
import { SITE_URL } from "@/lib/seo";
import { db } from "./db";
import { brandedEmailHtml } from "./email-template";
import { sendMail } from "./mail";
import * as schema from "./db/schema";

const GUARDED = new Set(["/sign-in/email"]);
const MAX_FAILURES = 10;
const LOCK_MS = 15 * 60 * 1000;

function auditTarget(email: unknown): string {
  return String(email ?? "").toLowerCase().slice(0, 200);
}

async function lockedOut(target: string): Promise<boolean> {
  const [lastOk] = await db
    .select({ at: schema.auditLog.createdAt })
    .from(schema.auditLog)
    .where(and(eq(schema.auditLog.action, "auth.ok"), eq(schema.auditLog.target, target)))
    .orderBy(desc(schema.auditLog.createdAt))
    .limit(1);
  const windowStart = new Date(Date.now() - LOCK_MS);
  const since = lastOk && lastOk.at > windowStart ? lastOk.at : windowStart;
  const [{ n }] = await db
    .select({ n: count() })
    .from(schema.auditLog)
    .where(and(eq(schema.auditLog.action, "auth.failed"), eq(schema.auditLog.target, target), gt(schema.auditLog.createdAt, since)));
  return n >= MAX_FAILURES;
}

function onCmsHost(headers: Headers | undefined): boolean {
  return normalizeHost(headers?.get("host") ?? "") === CMS_HOST;
}

/** One email with both: the link signs in on any device, the code is for typing on the open page. */
async function sendCmsLink(email: string, url: string) {
  const link = cmsLink(url, CMS_URL);
  const code = await getAuth().api.createVerificationOTP({ body: { email, type: "sign-in" } });
  await sendMail({
    to: email,
    subject: `${code} is your MIYO CMS sign-in code`,
    text: `Sign in to the MIYO CMS with this link:\n\n${link}\n\nOr type this code on the sign-in page: ${code}\n\nThe link and code work once and expire in 10 minutes. If you did not try to sign in, ignore this email.`,
    html: brandedEmailHtml({
      origin: SITE_URL,
      preheader: `Your sign-in code is ${code}. It expires in 10 minutes.`,
      heading: "Sign in to the MIYO CMS",
      paragraphs: ["Use the button, or type the code on the sign-in page."],
      code,
      button: { label: "Sign in to the CMS", url: link },
      note: "The link and code work once and expire in 10 minutes. If you did not try to sign in, ignore this email.",
    }),
  });
}

export function googleConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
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
    // Google sign-in is for existing staff only: sign-up is off, and a Google login links to the Studio user with the same email.
    socialProviders: googleConfigured()
      ? { google: { clientId: process.env.GOOGLE_CLIENT_ID!, clientSecret: process.env.GOOGLE_CLIENT_SECRET!, disableSignUp: true, prompt: "select_account" } }
      : {},
    account: { accountLinking: { enabled: true, trustedProviders: ["google"] } },
    emailAndPassword: {
      enabled: true,
      disableSignUp: true,
      minPasswordLength: 12,
      maxPasswordLength: 128,
    },
    databaseHooks: {
      user: {
        create: {
          // Only CMS emails can create an account (code and link emails go nowhere else); they get full access.
          before: async (u) => ({ data: { ...u, name: u.name || u.email.split("@")[0], role: isCmsEmail(u.email) ? "admin" : u.role } }),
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
        "/sign-in/email": { window: 60, max: 5 },
        "/change-password": { window: 60, max: 5 },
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
        if (!authPathAllowed(onCmsHost(ctx.headers), ctx.path)) throw new APIError("NOT_FOUND");
        if (ctx.path === "/sign-in/email-otp" && !isCmsEmail(ctx.body?.email)) throw new APIError("BAD_REQUEST", { message: "Invalid OTP" });
        if (!GUARDED.has(ctx.path)) return;
        const target = auditTarget(ctx.body?.email);
        if (await lockedOut(target)) {
          await db.insert(schema.auditLog).values({ action: "auth.locked", target });
          throw new APIError("TOO_MANY_REQUESTS", { message: "Too many failed attempts. Try again in 15 minutes." });
        }
      }),
      after: createAuthMiddleware(async (ctx) => {
        if (!GUARDED.has(ctx.path)) return;
        const failed = ctx.context.returned instanceof APIError;
        if (failed && (ctx.context.returned as APIError).status === "TOO_MANY_REQUESTS") return;
        const target = auditTarget(ctx.body?.email);
        await db.insert(schema.auditLog).values({ userId: ctx.context.newSession?.user.id ?? null, action: failed ? "auth.failed" : "auth.ok", target });
      }),
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 600,
        allowedAttempts: 3,
        // The code goes out inside the sign-in link email (sendCmsLink), so this send path emails nothing.
        sendVerificationOTP: async () => {},
      }),
      magicLink({
        expiresIn: 600,
        // Unknown emails get the same "sent" answer and no email, so the form does not reveal who has access.
        sendMagicLink: async ({ email, url }) => {
          if (isCmsEmail(email)) await sendCmsLink(email, url);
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
