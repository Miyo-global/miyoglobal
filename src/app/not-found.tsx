import type { Metadata } from "next";
import { LatestRoles } from "@/components/LatestRoles";
import { ButtonLink, Eyebrow, SearchBox } from "@/components/ui";
import { getBoard } from "@/server/job-board";
import SiteLayout, { metadata as siteMetadata } from "./(site)/layout";

export const metadata: Metadata = {
  ...siteMetadata,
  title: { absolute: "Page not found | MIYO Global" },
  description: "Page not found.",
  robots: { index: false, follow: false },
};

/** Any URL no route matches (and unknown blog URLs, rewritten here by src/proxy.ts) gets this page with a 404 status. */
export default async function NotFound() {
  const board = await getBoard();
  return (
    <SiteLayout>
      <section className="section">
        <div className="wrap">
          <Eyebrow>Error 404</Eyebrow>
          <h1 className="display">
            This page has <em>moved on.</em>
          </h1>
          <p className="lead" style={{ marginBlockStart: "var(--s-5)" }}>
            The page you were looking for does not exist or has moved. Pick a door below.
          </p>
          <div className="grid grid-2 doors" style={{ marginBlockStart: "var(--s-7)" }}>
            <div className="door">
              <p className="mono door-label">I&apos;m hiring</p>
              <ButtonLink href="/employers/request-talent">Request talent</ButtonLink>
              <ButtonLink href="/employers" variant="ghost">
                See how we hire
              </ButtonLink>
            </div>
            <div className="door">
              <p className="mono door-label">I&apos;m looking for a role</p>
              <SearchBox count={board.jobs.length} idPrefix="nf" />
            </div>
          </div>
        </div>
      </section>
      <LatestRoles board={board} count={4} />
    </SiteLayout>
  );
}
