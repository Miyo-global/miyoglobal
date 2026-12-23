/** Import first in integration tests: points every module at the disposable local test database, or leaves it unset. */
const url = process.env.RECRUIT_TEST_DATABASE_URL;
export const testDatabase = (() => {
  if (!url) return null;
  const u = new URL(url);
  // The suite drops and rebuilds the public schema, so only this exact local database is acceptable.
  if (u.searchParams.has("host") || !["localhost", "127.0.0.1"].includes(u.hostname) || u.pathname !== "/recruit_test") throw new Error("RECRUIT_TEST_DATABASE_URL must be a local database named recruit_test");
  return url;
})();

if (testDatabase)
  Object.assign(process.env, {
    DATABASE_URL: testDatabase, DATABASE_URL_UNPOOLED: testDatabase, NEXT_PUBLIC_ENV: "staging", NEXT_PUBLIC_SITE_URL: "http://localhost:3111",
    BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-0123", STAGING_EMAIL_ALLOWLIST: "@acme.test,@globex.test,@people.test,@miyo.test",
    ZEPTOMAIL_API_URL: "https://mail.test/send", ZEPTOMAIL_API_TOKEN: "test", EMAIL_FROM_ADDRESS: "no-reply@miyo.test",
  });
