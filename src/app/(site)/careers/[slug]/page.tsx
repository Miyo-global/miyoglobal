import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { JobDetail, loadJobView } from "@/components/careers/JobDetail";
import { type Block, type Job } from "@/lib/jobs";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import { absolute, ORG_ID, titleFor } from "@/lib/seo";
import { currentCandidateId } from "@/server/candidates";
import { getJob } from "@/server/job-board";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

function pageDef(job: Job): PageDef {
  return {
    path: `/careers/${job.slug}`,
    title: titleFor(`${job.title} (${job.ref})`, ""),
    description: job.summary.slice(0, 158),
    crumbs: [
      { name: "Careers", href: "/careers" },
      { name: job.ref, href: `/careers/${job.slug}` },
    ],
    og: { title: job.title, eyebrow: "Careers" },
    type: "ItemPage",
  };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const job = await getJob((await params).slug);
  return job ? defineMeta(pageDef(job)) : {};
}

const EMPLOYMENT: Record<string, string> = { permanent: "FULL_TIME", contract: "CONTRACTOR", "contract-to-hire": "CONTRACTOR" };

function jobPosting(job: Job, overview: Block[], url: string) {
  // Sample roles never carry JobPosting markup.
  if (!job.postedAt || job.isSample) return [];
  const text = overview.map((b) => (b.kind === "ul" ? b.items.join("\n") : b.text)).join("\n\n") || job.summary;
  return [
    {
      "@type": "JobPosting",
      "@id": `${url}#job`,
      title: job.title,
      description: text,
      datePosted: job.postedAt,
      ...(EMPLOYMENT[job.type] ? { employmentType: EMPLOYMENT[job.type] } : {}),
      identifier: { "@type": "PropertyValue", name: "MIYO Global", value: job.ref },
      hiringOrganization: { "@id": ORG_ID },
      jobLocation: { "@type": "Place", address: { "@type": "PostalAddress", addressLocality: job.location } },
      ...(job.workMode === "Remote" ? { jobLocationType: "TELECOMMUTE" } : {}),
    },
  ];
}

export default async function JobPage({ params }: Props) {
  const { slug } = await params;
  if (await currentCandidateId()) redirect(`/candidate/jobs/${slug}`);
  const v = await loadJobView(slug);
  if (!v) notFound();
  const def = pageDef(v.job);
  return (
    <>
      <JsonLd data={pageGraph(def, jobPosting(v.job, v.overview, absolute(def.path)))} />
      <JobDetail v={v} base="/careers" crumb="Careers" referHref={`/referrals?job=${encodeURIComponent(v.job.ref)}`} />
    </>
  );
}
