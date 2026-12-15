/**
 * Promote published Site content from staging to production from the command line (same code as Studio's button).
 *
 *   SOURCE_DATABASE_URL=<staging> TARGET_DATABASE_URL=<production> pnpm cms:promote            # dry run: shows the diff
 *   SOURCE_DATABASE_URL=<staging> TARGET_DATABASE_URL=<production> pnpm cms:promote --apply    # copies changed sections
 *   ... --apply --only=page.home,company                                                        # just these sections
 */
import { Pool } from "pg";
import { diffContent, promoteContent, sameDatabase, targetReady } from "../src/server/cms-promote-core";

const src = process.env.SOURCE_DATABASE_URL;
const dst = process.env.TARGET_DATABASE_URL;
if (!src || !dst) throw new Error("Set SOURCE_DATABASE_URL (staging) and TARGET_DATABASE_URL (production)");
if (sameDatabase(src, dst)) throw new Error("Source and target are the same database");

const apply = process.argv.includes("--apply");
const only = process.argv.find((a) => a.startsWith("--only="))?.slice(7).split(",").filter(Boolean);

const source = new Pool({ connectionString: src, max: 2 });
const target = new Pool({ connectionString: dst, max: 2 });
try {
  const problem = await targetReady(target);
  if (problem) throw new Error(problem);
  const diff = await diffContent(source, target);
  for (const d of diff) console.log(`${d.state === "same" ? " " : "*"} ${d.key.padEnd(20)} ${d.state}`);
  if (!apply) {
    console.log("\nDry run. Re-run with --apply to copy the * sections.");
  } else {
    const res = await promoteContent(source, target, { keys: only, actor: "cli" });
    console.log(`\nPromoted ${res.promoted.length} section(s): ${res.promoted.join(", ") || "none"}; ${res.images} image file(s).`);
    console.log("Production pages refresh on their next revalidation, or POST /api/cms/revalidate with x-cms-secret.");
  }
} finally {
  await Promise.all([source.end(), target.end()]);
}
