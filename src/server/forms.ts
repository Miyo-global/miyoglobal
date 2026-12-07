import "server-only";
import { NOINDEX } from "@/lib/seo";

/**
 * Staging shares production's database, mailer and referral sheet, so forms there run in dry-run mode:
 * full validation, the normal success payload with mode "dry-run", and nothing sent, written or uploaded
 * (not even the rate-limit row). FORMS_LIVE=true / false overrides; unset means live on production only.
 */
export function formsLive(): boolean {
  const flag = process.env.FORMS_LIVE;
  if (flag === "true") return true;
  if (flag === "false") return false;
  return !NOINDEX;
}

export const FORMS_MODE = () => (formsLive() ? "live" : "dry-run");
