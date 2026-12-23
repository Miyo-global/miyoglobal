/** Settings the recruitment platform needs, all fake. Mail goes to e2e/support/mock-fetch.cjs, which only writes a log. */
export const recruitEnv = {
  NEXT_PUBLIC_ENV: "staging",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3111",
  BETTER_AUTH_SECRET: "e2e-secret-e2e-secret-e2e-secret-0123456789",
  STAGING_EMAIL_ALLOWLIST: "@people.test,@acme.test,@globex.test,@miyo.test",
  ZEPTOMAIL_API_URL: "https://api.zeptomail.test/v1.1/email",
  ZEPTOMAIL_API_TOKEN: "e2e-token",
  ZEPTOMAIL_BOUNCE_ADDRESS: "bounce@miyoglobal.test",
  EMAIL_FROM_ADDRESS: "no-reply@miyoglobal.test",
  EMAIL_FROM_NAME: "MIYO Global",
  NODE_OPTIONS: `--require ${process.cwd()}/e2e/support/mock-fetch.cjs`,
};
