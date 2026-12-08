import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ApplyJobForm } from "@/components/careers/ApplyJobForm";
import { Logo } from "@/components/candidate/Logo";
import { Icon } from "@/components/ui/Icon";
import { statedType, typeName } from "@/lib/jobs";
import type { Me } from "@/lib/portal";
import { workModeLabel } from "@/lib/portal";
import { titleFor } from "@/lib/seo";
import { atsJob, atsJson, candidateSession } from "@/server/ats";
import { getJob } from "@/server/job-board";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const job = await getJob(slug);
  if (!job) return {};
  return { title: { absolute: titleFor(`Apply: ${job.title} (${job.ref})`, "") }, alternates: { canonical: `/careers/${slug}/apply` }, robots: { index: false, follow: true } };
}

export default async function ApplyJobPage({ params }: Props) {
  const { slug } = await params;
  const job = await getJob(slug);
  if (!job) notFound();
  const [detail, session] = await Promise.all([atsJob(job.ref), candidateSession()]);
  // Signed in: prefill from the candidate's profile. A stale session just leaves the form empty.
  const me = session ? (await atsJson<Me>("/api/site/portal/me", { session })).data : null;
  const type = statedType(detail?.contractType) ?? (job.type === "not-stated" ? null : job.type);
  const facts = [detail?.city || job.location, type && typeName(type), workModeLabel(detail?.workMode) ?? job.workMode].filter(Boolean).join(" · ");

  return (
    <>
      <header className="sticky top-0 z-40 bg-surface border-b border-outline-variant">
        <div className="max-w-5xl mx-auto px-6 lg:px-8 h-20 flex items-center justify-between gap-6">
          <Logo />
          <Link href={`/careers/${slug}`} className="font-label text-label-md text-on-surface-variant hover:text-on-surface inline-flex items-center gap-1">
            <Icon name="arrow_back" className="size-[18px]" />
            <span>Back to Job Details</span>
          </Link>
        </div>
      </header>
      <main id="main" className="flex-1 py-12">
        <div className="max-w-4xl mx-auto px-6 lg:px-8 flex flex-col gap-8">
          <ApplyJobForm slug={slug} jobRef={job.ref} title={job.title} facts={facts} questions={detail?.screeningQuestions ?? []} profile={me?.profile ?? null} />
        </div>
      </main>
    </>
  );
}
