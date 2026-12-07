import type { Metadata } from "next";
import { ButtonLink, CtaSlab, FraudNotice, PageHero } from "@/components/ui";
import { CLOSED_COPY } from "@/content/jobs";
import { deriveSector, sectorName, similarJobs, sortNewest, type Job } from "@/lib/jobs";
import { defineMeta } from "@/lib/meta";
import { getBoard } from "@/server/job-board";
import { SimilarRoles } from "../../jobs/_components/JobParts";
import "@/styles/pages/jobs.css";

/**
 * Internal route: src/proxy.ts rewrites /jobs/<slug> here, with HTTP 410, when the slug has a real sheet reference
 * but the role is no longer on the board. Never linked, never indexed; direct requests to /_job-closed get a 404.
 */
export const metadata: Metadata = {
  ...defineMeta({
    path: "/jobs",
    title: "This Role Is No Longer Open: See Similar Roles | MIYO Global",
    description: "The role you were looking for at MIYO Global has been filled or closed. See similar open roles in India and the UAE, or register your CV for the next one.",
    noindex: true,
  }),
  robots: { index: false, follow: true },
};

type Props = { params: Promise<{ slug: string }> };

export default async function JobClosed({ params }: Props) {
  const { slug } = await params;
  const board = await getBoard();
  const words = slug.replace(/-dm\d+(?:-\d+)?$/, "").replace(/-/g, " ");
  const ref = slug.match(/-(dm\d+)(?:-\d+)?$/)?.[1]?.toUpperCase();
  const sector = deriveSector(words);
  // Same sector as the closed role (guessed from its title words), else the newest roles.
  const probe = { slug, sector } as Job;
  const similar = similarJobs(board.jobs, probe, 3);
  const jobs = similar.length ? similar : sortNewest(board.jobs).slice(0, 3);
  return (
    <>
      <PageHero
        crumbs={[{ name: "Home", href: "/" }, { name: "Jobs", href: "/jobs" }]}
        eyebrow={ref ? `${ref} · Closed` : "Role closed"}
        title={
          <>
            This role is no longer <em>open.</em>
          </>
        }
        lead={CLOSED_COPY.lead}
        actions={
          <>
            <ButtonLink href={similar.length ? `/jobs/sector/${sector}` : "/jobs"}>{similar.length ? `See ${sectorName(sector).toLowerCase()} roles` : "See all roles"}</ButtonLink>
            <ButtonLink href="/candidates/register" variant="secondary">
              Register your CV
            </ButtonLink>
          </>
        }
      />
      <SimilarRoles jobs={jobs} title={similar.length ? "Similar roles open now" : "Roles open now"} />
      <section className="section-tight">
        <div className="wrap">
          <FraudNotice />
        </div>
      </section>
      <CtaSlab title="Register once, hear about the next one" text="Register your CV and a recruiter gets in touch when a role fits your experience." primary={{ href: "/candidates/register", label: "Register your CV" }} secondary={{ href: "/jobs", label: "Search jobs" }} />
    </>
  );
}
