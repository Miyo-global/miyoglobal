/** Candidate portal shapes (PORTAL_CONTRACT.md) and pure display helpers shared by the /candidate pages. */

export type PortalStatus = "under_review" | "shortlisted" | "interview" | "offer" | "hired" | "closed";

export type Profile = {
  fullName: string;
  email: string;
  phone: string | null;
  currentTitle: string | null;
  experienceYears: number | null;
  noticePeriodDays: number | null;
  location: string | null;
  expectedCtc: string | null;
  linkedinUrl: string | null;
  qualification: string | null;
  university: string | null;
  graduationYear: number | null;
  skills: string[];
  preferredLocations: string[];
  currentCtc: string | null;
  /** ISO time the candidate agreed to the privacy notice, or null. */
  consentAt: string | null;
};

export type ApplicationRow = { id: string; code: string; ref: string; title: string; appliedAt: string; status: PortalStatus; statusLabel: string; updatedAt: string };
export type Interview = { id: string; applicationId: string; title: string; ref: string; startsAt: string; endsAt: string; mode: string; joinUrl: string | null };
export type PortalDocument = { id: string; name: string; kind: string; uploadedAt: string; status: string };

export type Me = {
  profile: Profile;
  completion: number;
  lastActiveAt: string | null;
  stats: { total: number; underReview: number; shortlisted: number; interviews: number; offers: number; closed: number };
  referralCount: number;
  documentCount: number;
  applications: ApplicationRow[];
  interviews: Interview[];
  notifications: { id: string; text: string; at: string }[];
};

export type ApplicationDetail = {
  application: { id: string; code: string; ref: string; title: string; location: string | null; workMode: string | null; appliedAt: string; status: PortalStatus; statusLabel: string };
  timeline: { label: string; at: string; detail: string | null }[];
  interviews: Interview[];
  messages: { from: string; at: string; text: string }[];
  offer: null | { id: string; status: "released" | "accepted" | "declined" | "expired"; releasedAt: string; expiresAt: string | null; canRespond: boolean };
  documents: PortalDocument[];
};

export type Referral = { id: string; candidate: string; ref: string; title: string; referredAt: string; status: PortalStatus; statusLabel: string };

/** Badge colours from the Stitch dashboard. */
export const STATUS_BADGE: Record<PortalStatus, string> = {
  under_review: "bg-surface-container text-on-surface",
  shortlisted: "bg-primary-container text-on-primary-container",
  interview: "bg-accent-container text-on-accent-container",
  offer: "bg-success-container text-on-success-container",
  hired: "bg-success-container text-on-success-container",
  closed: "bg-surface-container text-on-surface",
};

const TZ = "Asia/Kolkata";
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });
const time = (iso: string) => new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: TZ });

/** "7 Dec 2026" (IST). */
export const fmtDate = (iso: string) => day(iso);
/** "7 Dec 2026, 10:30 AM" (IST). */
export const fmtDateTime = (iso: string) => `${day(iso)}, ${time(iso)}`;
/** "Today, 10:30 AM" on the same IST day as `now`, otherwise "7 Dec 2026". */
export const fmtUpdated = (iso: string, now = new Date()) => (day(iso) === day(now.toISOString()) ? `Today, ${time(iso)}` : day(iso));
/** "9 Dec 2026 · 3:00 PM IST". */
export const fmtSlot = (iso: string) => `${day(iso)} · ${time(iso)} IST`;
/** "Tuesday, 9 Dec 2026 · 3:00 PM – 4:00 PM IST". */
export const fmtSlotRange = (start: string, end: string) =>
  `${new Date(start).toLocaleDateString("en-GB", { weekday: "long", timeZone: TZ })}, ${day(start)} · ${time(start)} – ${time(end)} IST`;

/** "8+ yrs", "3–5 yrs", or null. */
export function expLabel(min: number | null | undefined, max: number | null | undefined, unit = "yrs") {
  if (min != null && max != null && max > min) return `${min}–${max} ${unit}`;
  if (min != null) return `${min}+ ${unit}`;
  if (max != null) return `Up to ${max} ${unit}`;
  return null;
}

/** "hybrid" → "Hybrid", "onsite" → "On-site", "remote" → "Remote"; unknown values pass through. */
export function workModeLabel(mode: string | null | undefined) {
  const m = (mode ?? "").trim().toLowerCase().replace(/[\s_-]+/g, "");
  if (!m) return null;
  if (m === "onsite") return "On-site";
  return m === "hybrid" ? "Hybrid" : m === "remote" ? "Remote" : mode!.trim();
}

export type ScreeningQuestion = { id: string; question: string; kind: "text" | "number" | "yesno"; required: boolean };

/** Checks one screening answer against its question: the trimmed answer, "" for a skipped optional one, or null when invalid. */
export function screeningAnswer(q: ScreeningQuestion, raw: string): string | null {
  const a = raw.trim().slice(0, 2000);
  if (!a) return q.required ? null : "";
  if (q.kind === "number") return Number.isFinite(Number(a)) ? a : null;
  if (q.kind === "yesno") return a === "Yes" || a === "No" ? a : null;
  return a;
}

export const DOC_KIND: Record<string, string> = { cv: "Resume", cover_letter: "Cover Letter", certificate: "Certificate" };
