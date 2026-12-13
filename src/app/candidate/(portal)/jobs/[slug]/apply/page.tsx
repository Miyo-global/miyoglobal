import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ApplyJobForm } from "@/components/careers/ApplyJobForm";
import { QuickApply } from "@/components/careers/QuickApply";
import { Icon } from "@/components/ui/Icon";
import { typeName } from "@/lib/jobs";
import { fmtDate } from "@/lib/portal";
import { appliedJobs, currentCandidateId, latestCv, signedInProfile } from "@/server/candidates";
import { loginUrl } from "@/server/google";
import { getJob } from "@/server/job-board";
import { quickApplyMissing } from "./ready";

const NOTICE: Record<number, string> = { 0: "Immediate" };

/**
 * Apply inside the portal. A candidate with a complete profile and a CV on file applies in one click;
 * otherwise (or with ?edit=1) the full form opens, prefilled from the profile. Applied roles go back to the role page.
 */
export default async function PortalApply({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ edit?: string }> }) {
  const { slug } = await params;
  const { edit } = await searchParams;
  const job = await getJob(slug);
  if (!job) notFound();
  const id = await currentCandidateId();
  const profile = await signedInProfile();
  if (!id || !profile) redirect(loginUrl(`/candidate/jobs/${slug}/apply`));
  const [applied, cv] = await Promise.all([appliedJobs(id), latestCv(id)]);
  if (applied[job.ref]) redirect(`/candidate/jobs/${slug}`);

  const type = job.type === "not-stated" ? null : job.type;
  const facts = [job.location, type && typeName(type), job.workMode].filter(Boolean).join(" · ");
  const missing = quickApplyMissing(profile);
  const quick = !edit && cv && missing.length === 0;

  return (
    <div className="max-w-4xl mx-auto px-6 lg:px-8 flex flex-col gap-6">
      <Link href={`/candidate/jobs/${slug}`} className="self-start font-label text-label-md text-on-surface-variant hover:text-on-surface inline-flex items-center gap-1">
        <Icon name="arrow_back" className="size-[18px]" />
        <span>Back to role</span>
      </Link>
      {quick ? (
        <QuickApply
          slug={slug}
          jobRef={job.ref}
          title={job.title}
          facts={facts}
          cv={{ name: cv.name, uploaded: fmtDate(cv.uploadedAt) }}
          summary={[
            ["Name", profile.fullName],
            ["Email", profile.email],
            ["Mobile", profile.phone ?? ""],
            ["Current location", profile.location ?? ""],
            ["Current title", profile.currentTitle || "-"],
            ["Total experience", `${profile.experienceYears} years`],
            ["Expected CTC", profile.expectedCtc ?? ""],
            ["Notice period", NOTICE[profile.noticePeriodDays!] ?? `${profile.noticePeriodDays} days`],
          ]}
        />
      ) : (
        <>
          {!edit && (
            <p className="p-4 rounded-DEFAULT bg-surface-container-low border border-outline-variant font-body text-body-sm text-on-surface-variant">
              Tip: add your {[...missing, ...(cv ? [] : ["CV"])].join(", ")} on{" "}
              <Link href="/candidate/profile" className="text-on-surface underline">
                Profile &amp; Documents
              </Link>{" "}
              to apply to future roles in one click.
            </p>
          )}
          <ApplyJobForm slug={slug} jobRef={job.ref} title={job.title} facts={facts} questions={[]} profile={profile} base="/candidate/jobs" />
        </>
      )}
    </div>
  );
}
