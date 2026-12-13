import { notFound, redirect } from "next/navigation";
import { currentCandidateId } from "@/server/candidates";
import { loginUrl } from "@/server/google";
import { getJob } from "@/server/job-board";

export const dynamic = "force-dynamic";

/** Old apply link: applying now happens inside the candidate portal, and signing in lands there too. */
export default async function ApplyJobPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!(await getJob(slug))) notFound();
  const to = `/candidate/jobs/${slug}/apply`;
  redirect((await currentCandidateId()) ? to : loginUrl(to));
}
