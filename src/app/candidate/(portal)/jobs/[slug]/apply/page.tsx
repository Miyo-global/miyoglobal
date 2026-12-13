import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ApplyJobForm } from "@/components/careers/ApplyJobForm";
import { Icon } from "@/components/ui/Icon";
import { typeName } from "@/lib/jobs";
import { signedInProfile } from "@/server/candidates";
import { getJob } from "@/server/job-board";

/** The apply form inside the portal: same form as /careers/[slug]/apply, with the portal header and links back into the portal. */
export default async function PortalApply({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const job = await getJob(slug);
  if (!job) notFound();
  const profile = await signedInProfile();
  if (!profile) redirect("/candidate/login");
  const type = job.type === "not-stated" ? null : job.type;
  const facts = [job.location, type && typeName(type), job.workMode].filter(Boolean).join(" · ");
  return (
    <div className="max-w-4xl mx-auto px-6 lg:px-8 flex flex-col gap-8">
      <Link href={`/candidate/jobs/${slug}`} className="self-start font-label text-label-md text-on-surface-variant hover:text-on-surface inline-flex items-center gap-1">
        <Icon name="arrow_back" className="size-[18px]" />
        <span>Back to Job Details</span>
      </Link>
      <ApplyJobForm slug={slug} jobRef={job.ref} title={job.title} facts={facts} questions={[]} profile={profile} base="/candidate/jobs" />
    </div>
  );
}
