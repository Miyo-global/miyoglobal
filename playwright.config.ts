import { defineConfig } from "@playwright/test";
import { recruitEnv } from "./e2e/support/env";

const port = 3111;

export default defineConfig({
  testDir: "e2e",
  timeout: 90_000,
  workers: 1,
  fullyParallel: false,
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${port}`, trace: "retain-on-failure" },
  webServer: {
    command: `pnpm start -p ${port}`,
    port,
    reuseExistingServer: false,
    env: {
      ...recruitEnv,
      // Must match the build: "staging" opens recruitment, "production" closes it (studio.spec.ts).
      NEXT_PUBLIC_ENV: process.env.NEXT_PUBLIC_ENV ?? "production",
      // Staging runs forms as dry runs; the mock receives them here instead.
      FORMS_LIVE: "true",
      DATABASE_URL: process.env.DATABASE_URL ?? "",
      BETTER_AUTH_URL: `http://adm.localhost:${port}`,
      CRON_SECRET: "e2e-cron-secret",
      INDEXNOW_KEY: "e2ekey1234567890",
      R2_ACCOUNT_ID: "e2e",
      R2_ACCESS_KEY_ID: "e2e",
      R2_SECRET_ACCESS_KEY: "e2e",
      R2_PUBLIC_BUCKET: "e2e-public",
      CONTACT_TO_EMAIL: "staffing@miyoglobal.test",
      REFERRAL_SCRIPT_URL: "https://apps.test/exec",
      REFERRAL_SCRIPT_SECRET: "s3cret",
    },
  },
});
