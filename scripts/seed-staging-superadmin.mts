/** Invites the first Superadmin on staging. See docs/RECRUITMENT.md. Flags: --resend, --reset-mfa */
import { bootstrapSuperadmin } from "../src/server/recruit/bootstrap";
import { recruitProblems } from "../src/server/recruit/env";

const problems = recruitProblems();
if (problems.length) {
  console.error(`Refusing to run: this is not a verified staging setup. Check ${problems.join(", ")}.`);
  process.exit(1);
}
const email = process.env.STAGING_SUPERADMIN_EMAIL?.trim().toLowerCase();
if (!email) {
  console.log("Skipped: STAGING_SUPERADMIN_EMAIL is not set.");
  process.exit(0);
}
const r = await bootstrapSuperadmin(email, { resend: process.argv.includes("--resend"), resetMfa: process.argv.includes("--reset-mfa") });
console.log(r.message);
process.exit(r.ok ? 0 : 1);
