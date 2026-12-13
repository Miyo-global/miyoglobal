import Link from "next/link";
import { EmailSignIn } from "./EmailSignIn";
import { Notice } from "./ui";

/** One sign-in page for candidates: Google, or an emailed link and code. New accounts are created on first sign-in and sent to onboarding. */
export function LoginPanel({
  google,
  googleFailed = false,
  linkFailed = false,
  next,
}: {
  google: boolean;
  googleFailed?: boolean;
  linkFailed?: boolean;
  next?: string | null;
}) {
  const href = `/api/candidate/google${next ? `?next=${encodeURIComponent(next)}` : ""}`;
  return (
    <>
      {google && (
        <>
          <a
            href={href}
            className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90"
          >
            Continue with Google
          </a>
          <div
            className="flex items-center gap-3 font-label text-label-sm text-on-surface-variant"
            aria-hidden="true"
          >
            <span className="h-px flex-1 bg-outline-variant" />
            or
            <span className="h-px flex-1 bg-outline-variant" />
          </div>
        </>
      )}
      <EmailSignIn next={next} />
      <p className="font-body text-body-sm text-on-surface-variant">
        New here? Your candidate account is created the first time you sign in.
        By continuing you agree to the{" "}
        <Link href="/terms" className="underline text-on-surface">
          Terms
        </Link>{" "}
        &amp;{" "}
        <Link href="/privacy-policy" className="underline text-on-surface">
          Privacy Policy
        </Link>
        .
      </p>
      {googleFailed && (
        <Notice
          state={{ error: "Google sign-in didn't work. Please try again." }}
        />
      )}
      {linkFailed && (
        <Notice
          state={{
            error:
              "That sign-in link has expired or was already used. Request a new email.",
          }}
        />
      )}
    </>
  );
}
