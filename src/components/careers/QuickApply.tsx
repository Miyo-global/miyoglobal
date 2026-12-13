"use client";

import Link from "next/link";
import { useActionState } from "react";
import { quickApply } from "@/app/candidate/(portal)/jobs/[slug]/apply/actions";
import type { ApplyState } from "@/app/(apply)/careers/[slug]/apply/actions";
import { Icon } from "@/components/ui/Icon";

type Props = {
  slug: string;
  jobRef: string;
  title: string;
  facts: string;
  summary: [string, string][];
  cv: { name: string; uploaded: string };
};

/** One-click apply inside the portal: shows what will be sent (saved profile and latest CV), one consent tick, one button. */
export function QuickApply({ slug, jobRef, title, facts, summary, cv }: Props) {
  const [state, action, pending] = useActionState<ApplyState, FormData>(quickApply, null);

  if (state?.ok)
    return (
      <div className="p-8 rounded-lg bg-success-container border border-success text-on-success-container flex flex-col gap-4" role="status">
        <div className="flex items-center gap-3">
          <Icon name="check_circle" className="size-6" />
          <h1 className="font-headline text-headline-sm">Application submitted</h1>
        </div>
        <p className="font-body text-body-md">
          You applied for <strong>{title} ({jobRef})</strong>.
          {state.code && (
            <>
              {" "}
              Your Application ID is <strong className="tabular-nums">{state.code}</strong>.
            </>
          )}{" "}
          A confirmation email is on its way, and the application now shows under My Applications.
        </p>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link href="/candidate#applications" className="px-5 py-2.5 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md">
            View My Applications
          </Link>
          <Link href="/candidate/jobs" className="px-5 py-2.5 rounded-DEFAULT bg-surface text-on-surface border border-outline-variant font-label text-label-md">
            Browse More Roles
          </Link>
        </div>
      </div>
    );

  return (
    <form action={action} className="rounded-lg bg-surface border border-outline-variant flex flex-col">
      <input type="hidden" name="slug" value={slug} />
      <div className="p-6 border-b border-outline-variant">
        <span className="font-label text-label-sm uppercase text-on-surface-variant">Apply for Job ID {jobRef}</span>
        <h1 className="font-headline text-headline-sm text-on-surface mt-1">{title}</h1>
        {facts && <p className="font-body text-body-sm text-on-surface-variant">{facts}</p>}
      </div>
      <div className="p-6 flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          <h2 className="font-headline text-title-lg text-on-surface">Apply with your saved profile</h2>
          <p className="font-body text-body-sm text-on-surface-variant">We send the details and CV below to our recruitment team. Nothing else to fill in.</p>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 font-body text-body-sm">
          {summary.map(([k, v]) => (
            <div key={k} className="flex flex-col">
              <dt className="text-on-surface-variant">{k}</dt>
              <dd className="text-on-surface font-semibold break-words">{v}</dd>
            </div>
          ))}
        </dl>
        <div className="p-4 rounded-DEFAULT bg-surface-container-low border border-outline-variant flex items-center gap-3">
          <Icon name="description" className="size-6 text-on-surface-variant" />
          <div className="flex flex-col min-w-0">
            <span className="font-label text-label-md text-on-surface truncate">{cv.name}</span>
            <span className="font-body text-body-sm text-on-surface-variant">CV on file, uploaded {cv.uploaded}</span>
          </div>
        </div>
        <label className="flex items-start gap-3 cursor-pointer">
          <input name="consent" type="checkbox" required className="mt-0.5 rounded-sm border-outline-variant text-primary focus:ring-primary" />
          <span className="font-body text-body-sm text-on-surface">I consent to MIYO Global processing my personal data for recruitment evaluation under the Privacy &amp; Cookie Policy.</span>
        </label>
        {state?.ok === false && (
          <p role="alert" className="p-3 rounded-DEFAULT bg-error-container text-on-error-container font-body text-body-sm">
            {state.error}
          </p>
        )}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-outline-variant">
          <Link href={`/candidate/jobs/${slug}/apply?edit=1`} className="font-label text-label-md text-on-surface-variant hover:text-on-surface hover:underline">
            Edit details or use a different CV
          </Link>
          <button type="submit" disabled={pending} className="px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60">
            {pending ? "Submitting..." : "Submit Application"}
          </button>
        </div>
      </div>
    </form>
  );
}
