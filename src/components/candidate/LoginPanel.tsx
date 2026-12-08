import Link from "next/link";
import { Notice } from "./ui";

/** One sign-in for candidates: Google. New accounts are created on first sign-in and sent to onboarding. */
export function LoginPanel({ google, googleFailed = false, next }: { google: boolean; googleFailed?: boolean; next?: string | null }) {
  const href = `/api/candidate/google${next ? `?next=${encodeURIComponent(next)}` : ""}`;
  return (
    <>
      {google ? (
        <a href={href} className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90">
          Continue with Google
        </a>
      ) : (
        <Notice state={{ error: "Sign-in is not available right now. Please try again later." }} />
      )}
      <p className="font-body text-body-sm text-on-surface-variant">
        New here? Continuing with Google creates your candidate account. By continuing you agree to the{" "}
        <Link href="/terms" className="underline text-on-surface">
          Terms
        </Link>{" "}
        &amp;{" "}
        <Link href="/privacy-policy" className="underline text-on-surface">
          Privacy Policy
        </Link>
        .
      </p>
      {googleFailed && <Notice state={{ error: "Google sign-in didn't work. Please try again." }} />}
    </>
  );
}
