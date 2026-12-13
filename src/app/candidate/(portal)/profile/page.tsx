import { autofillEnabled } from "@/server/cv-parse";
import { ProfileForm } from "@/components/candidate/ProfileForm";
import { getMe, listDocuments, requireCandidate } from "@/server/candidates";

export default async function CandidateProfile() {
  const [me, documents] = await Promise.all([
    getMe(),
    requireCandidate().then(listDocuments),
  ]);
  const pct = Math.max(0, Math.min(100, Math.round(me.completion)));
  return (
    <div className="max-w-5xl mx-auto px-6 lg:px-8 flex flex-col gap-8">
      <div className="p-6 rounded-lg bg-surface border border-outline-variant flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="font-headline text-headline-sm text-on-surface">
            Candidate Profile
          </h1>
          <p className="font-body text-body-sm text-on-surface-variant">
            Keep your details and documents updated to fast-track applications.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-label text-label-md text-on-surface tabular-nums">
            {pct}% Complete
          </span>
          <div
            className="w-32 h-2.5 rounded-full bg-surface-container overflow-hidden"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Profile completion"
          >
            <div
              className="h-full bg-accent rounded-full"
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>
      <ProfileForm
        profile={me.profile}
        documents={documents}
        autofill={autofillEnabled()}
      />
    </div>
  );
}
