/** One-time copy of the jobs that are already public. Dry run unless --apply. Reads only; the Google Sheet is never touched. */
import { readFileSync } from "node:fs";
import { normalizeSheetJobs } from "../src/lib/jobs";
import { db } from "../src/server/db/index";
import { recImportRuns } from "../src/server/db/recruit-schema";
import { audit } from "../src/server/recruit/audit";
import { recruitProblems } from "../src/server/recruit/env";
import { importJobs } from "../src/server/recruit/jobs";

const problems = recruitProblems();
if (problems.length) {
  console.error(`Refusing to run: this is not a verified staging setup. Check ${problems.join(", ")}.`);
  process.exit(1);
}
const args = process.argv.slice(2);
const apply = args.includes("--apply");
const source = args.find((a) => !a.startsWith("--")) ?? "https://www.miyoglobal.com/api/jobs";
const raw = /^https:\/\//.test(source) ? await (await fetch(source, { signal: AbortSignal.timeout(30_000) })).json() : JSON.parse(readFileSync(source, "utf8"));
if (!Array.isArray(raw?.jobs)) throw new Error("The source has no jobs list.");
// Only public fields are kept, whatever else the source sends.
const rows = (raw.jobs as Record<string, unknown>[]).map(({ jobId, role, location, description, status, createdDate, contractType, department }) => ({ jobId, role, location, description, status, createdDate, contractType, department }));

const who = { userId: null, email: "job import script", role: "SYSTEM", requestId: crypto.randomUUID(), ip: "", userAgent: "" };
const summary = { source, closedOrBlank: rows.length - normalizeSheetJobs(rows).length, ...(await importJobs(who, normalizeSheetJobs(rows), apply)) };
if (apply) {
  await db.insert(recImportRuns).values({ source, summary });
  await audit(db, who, { action: "job.import_run", resource: "job", metadata: { source, created: summary.created.length, skipped: summary.skipped.length, invalid: summary.invalid.length } });
}
console.log(JSON.stringify(summary, null, 2));
console.log(apply ? "Import finished." : "Dry run: nothing was written. Add --apply to import.");
process.exit(0);
