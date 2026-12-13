import { loginUrl } from "@/server/google";

/** Stands in for the apply or referral form until the visitor signs in. */
export function SignInPrompt({ next, text }: { next: string; text: string }) {
  return (
    <div className="max-w-7xl mx-auto px-6 lg:px-8">
      <div className="max-w-xl mx-auto p-8 rounded-lg bg-surface border border-outline-variant flex flex-col items-center gap-4 text-center">
        <h2 className="font-headline text-title-lg text-on-surface">
          Sign in to continue
        </h2>
        <p className="font-body text-body-sm text-on-surface-variant">{text}</p>
        <a
          href={loginUrl(next)}
          className="inline-flex items-center justify-center px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90"
        >
          Sign in
        </a>
      </div>
    </div>
  );
}
