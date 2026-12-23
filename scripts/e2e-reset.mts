import { execSync } from "node:child_process";
import pg from "pg";

// This rebuilds the whole database, so it accepts only a local one that is named for the job (or CI's own container).
const url = new URL(process.env.DATABASE_URL ?? "postgres://unset/");
const local = !url.searchParams.has("host") && ["localhost", "127.0.0.1"].includes(url.hostname);
if (!local || !(url.pathname.endsWith("_e2e") || (process.env.CI && url.pathname === "/miyo"))) {
  console.error("e2e-reset: refusing to run. DATABASE_URL must be a local database whose name ends in _e2e.");
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: url.href });
await pool.query("DROP SCHEMA IF EXISTS drizzle CASCADE; DROP SCHEMA public CASCADE; CREATE SCHEMA public");
await pool.end();
const env = { ...process.env, DATABASE_URL_UNPOOLED: url.href };
const run = (cmd: string, extra: Record<string, string> = {}) => execSync(cmd, { stdio: "inherit", env: { ...env, ...extra } });
run("pnpm db:migrate");
run("pnpm db:seed");

const { recruitEnv } = await import("../e2e/support/env");
run("pnpm db:import-jobs e2e/support/jobs.json --apply", recruitEnv);
run("pnpm db:seed:staging-superadmin", { ...recruitEnv, STAGING_SUPERADMIN_EMAIL: "root@miyo.test" });
