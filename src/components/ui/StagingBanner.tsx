import { NOINDEX } from "@/lib/seo";

/** Shown on form pages wherever forms are in dry-run mode (staging). */
export function StagingFormBanner() {
  const live = process.env.FORMS_LIVE === "true" || (process.env.FORMS_LIVE !== "false" && !NOINDEX);
  if (live) return null;
  return (
    <p className="staging-banner mono" role="note">
      Staging: submissions are not sent
    </p>
  );
}
