/** Analytics event names. Pushed to the existing GTM dataLayer on production only (GTM is not loaded on staging). */
export const EVENTS = {
  letsTalk: "cta_lets_talk",
  contactSubmit: "contact_submit",
  referralSubmit: "referral_submit",
  requestTalent: "cta_request_talent",
  searchJobs: "cta_search_jobs",
  jobView: "job_view",
  jobApplySubmit: "job_apply_submit",
  briefSubmit: "brief_submit",
  cvUpload: "cv_upload",
} as const;

export type EventName = (typeof EVENTS)[keyof typeof EVENTS];

export function track(event: EventName, data: Record<string, string | number> = {}) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { dataLayer?: unknown[] };
  w.dataLayer?.push({ event, ...data });
}
