import { autofillEnabled } from "@/server/cv-parse";
import Link from "next/link";
import { ProfileForm } from "@/components/candidate/ProfileForm";
import { getMe } from "@/server/candidates";
import { safeNext } from "@/server/google";

/** First stop after a new candidate's sign-in: email comes from sign-in, the rest is filled in here. */
export default async function CandidateWelcome({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [me, { next }] = await Promise.all([getMe(), searchParams]);
  const to = safeNext(next) ?? "/candidate";
  return (
    <div className="max-w-5xl mx-auto px-6 lg:px-8 flex flex-col gap-8">
      <div className="p-6 rounded-lg bg-surface border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-sm text-on-surface">
            Welcome, {me.profile.fullName.split(" ")[0]}
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Add your phone, experience, skills and CV so recruiters can match
            you to roles. You can change these later.
          </p>
        </div>
        <Link
          href={to}
          className="shrink-0 px-4 py-2 rounded-DEFAULT bg-primary text-on-primary font-label text-label-md hover:opacity-90"
        >
          Continue
        </Link>
      </div>
      <ProfileForm
        profile={me.profile}
        documents={[]}
        autofill={autofillEnabled()}
      />
    </div>
  );
}
