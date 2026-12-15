import type { Metadata } from "next";
import Link from "next/link";
import { formatIst } from "@/lib/ist";
import { promotionConfig, promotionDiff } from "@/server/cms-promote";
import { requireStaff } from "@/server/guards";
import { PromoteForm } from "./promote-form";

export const metadata: Metadata = { title: "Promote to production" };

const STATE: Record<string, string> = {
  same: "Same on production",
  changed: "Different on production",
  "new-on-target": "Not on production yet",
  "reset-to-defaults": "Production will go back to the original wording",
};

export default async function PromotePage() {
  await requireStaff("promoteContent");
  const cfg = promotionConfig();
  const diff = cfg.enabled ? await promotionDiff() : null;
  return (
    <>
      <p className="muted small">
        <Link href="/content">Site content</Link> / Promote to production
      </p>
      <div className="page-head">
        <div>
          <h1>Promote to production</h1>
          <p className="muted">
            Copies the published Site content from this staging site to www.miyoglobal.com, together with the images it uses. Drafts, blog posts, users and candidate data are never copied.
          </p>
        </div>
      </div>
      {!cfg.enabled ? (
        <section className="card">
          <h2>Switched off</h2>
          <p>{cfg.reason}</p>
          <p className="muted small">
            To switch it on, the staging project needs CMS_PROMOTE_ENABLED=true, CMS_PROMOTE_TARGET_DATABASE_URL, CMS_PROMOTE_TARGET_SITE_URL and CMS_REVALIDATE_SECRET (see docs/CMS.md). Production also needs the Site content tables (drizzle/0003_cms.sql) and the same CMS_REVALIDATE_SECRET.
          </p>
        </section>
      ) : "error" in diff! ? (
        <section className="card">
          <h2>Cannot compare with production</h2>
          <p className="error">{diff.error}</p>
        </section>
      ) : (
        <section className="card">
          <h2>{cfg.mode === "auto" ? "Automatic: every publish on staging goes to production" : "Manual: choose what to send"}</h2>
          <PromoteForm
            rows={diff!.rows.map((r) => ({
              key: r.key,
              label: r.label,
              state: STATE[r.state] ?? r.state,
              changed: r.state !== "same",
              staging: r.sourceAt ? formatIst(new Date(r.sourceAt)) : "Original wording",
              production: r.targetAt ? formatIst(new Date(r.targetAt)) : "Original wording",
            }))}
          />
        </section>
      )}
    </>
  );
}
