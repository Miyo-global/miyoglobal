import {
  CITIES,
  GRADUATION_MIN,
  MAX_PREFERRED,
  MAX_SKILLS,
  NOTICE_PERIODS,
  QUALIFICATIONS,
  SALARY_BANDS,
  formatPhone,
  graduationMax,
  phoneError,
  toExperience,
} from "./profile-options";

/** The form's field names, as posted. */
export const PROFILE_INPUTS = [
  "fullName",
  "phoneCountry",
  "phone",
  "currentTitle",
  "expYears",
  "expMonths",
  "noticePeriodDays",
  "location",
  "preferredLocations",
  "currentCtc",
  "expectedCtc",
  "linkedinUrl",
  "qualification",
  "university",
  "graduationYear",
  "skills",
  "consent",
] as const;
export type ProfileInput = Record<(typeof PROFILE_INPUTS)[number], string>;
export type FieldErrors = Partial<
  Record<(typeof PROFILE_INPUTS)[number] | "document", string>
>;

export type ProfileData = {
  fullName: string;
  phone: string;
  currentTitle: string | null;
  experienceYears: number;
  noticePeriodDays: number;
  location: string;
  preferredLocations: string[];
  currentCtc: string | null;
  expectedCtc: string | null;
  linkedinUrl: string | null;
  qualification: string;
  university: string | null;
  graduationYear: number | null;
  skills: string[];
};

const NAME = /^\p{L}[\p{L}\p{M} .'-]*$/u;
const PLACE = /^\p{L}[\p{L}\p{M}\d .,'()/-]*$/u;
const LINKEDIN =
  /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/(in|pub)\/[\p{L}\p{N}\-_%.]{2,100}\/?$/iu;

/** Comma-separated list, trimmed, de-duplicated case-insensitively. */
export const splitList = (s: string) => {
  const seen = new Set<string>();
  return s
    .split(",")
    .map((x) => x.trim().replace(/\s+/g, " "))
    .filter(
      (x) => x && !seen.has(x.toLowerCase()) && seen.add(x.toLowerCase()),
    );
};

/** Accepts "linkedin.com/in/x" or "www.linkedin.com/in/x/?trk=…" and returns the clean https URL. */
export function normalizeLinkedIn(raw: string): string {
  let s = raw.trim();
  if (!s) return "";
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  s = s.replace(/^http:\/\//i, "https://").replace(/[?#].*$/, "");
  return s;
}

export const canonicalCity = (s: string) =>
  CITIES.find((c) => c.toLowerCase() === s.trim().toLowerCase()) ??
  s.trim().replace(/\s+/g, " ");

/**
 * Validates the profile form. Every rule runs on the client (inline errors as
 * you go) and again on the server, which is the one that counts.
 */
export function validateProfile(
  raw: Partial<ProfileInput>,
  opts: { needConsent: boolean },
): { ok: true; data: ProfileData } | { ok: false; errors: FieldErrors } {
  const v = (k: keyof ProfileInput) => (raw[k] ?? "").trim();
  const e: FieldErrors = {};

  const fullName = v("fullName").replace(/\s+/g, " ");
  if (!fullName) e.fullName = "Enter your full name.";
  else if (fullName.length < 2 || fullName.length > 120)
    e.fullName = "Name must be 2 to 120 characters.";
  else if (!NAME.test(fullName))
    e.fullName = "Use letters, spaces, dots, apostrophes or hyphens only.";

  const pe = phoneError(v("phoneCountry"), v("phone"));
  if (pe) e.phone = pe;

  const years = v("expYears");
  const months = v("expMonths") || "0";
  const y = Number(years);
  const m = Number(months);
  if (years === "")
    e.expYears =
      "Select your total experience (choose 0 if you are a fresher).";
  else if (
    !Number.isInteger(y) ||
    y < 0 ||
    y > 31 ||
    !Number.isInteger(m) ||
    m < 0 ||
    m > 11
  )
    e.expYears = "Select years and months from the lists.";
  const experience = e.expYears ? 0 : toExperience(y, y === 31 ? 0 : m);

  const currentTitle = v("currentTitle").replace(/\s+/g, " ");
  if (!currentTitle && !e.expYears && experience > 0)
    e.currentTitle = "Enter your current or last designation.";
  else if (
    currentTitle &&
    (currentTitle.length < 2 ||
      currentTitle.length > 120 ||
      !/\p{L}/u.test(currentTitle))
  )
    e.currentTitle = "Designation must be 2 to 120 characters.";

  const notice = v("noticePeriodDays");
  if (notice === "") e.noticePeriodDays = "Select your notice period.";
  else if (!NOTICE_PERIODS.some(([d]) => String(d) === notice))
    e.noticePeriodDays = "Select a notice period from the list.";

  const location = canonicalCity(v("location"));
  if (!location) e.location = "Enter your current city.";
  else if (location.length < 2 || location.length > 80 || !PLACE.test(location))
    e.location = "Enter a valid city name.";

  const preferred = splitList(v("preferredLocations")).map(canonicalCity);
  if (preferred.length > MAX_PREFERRED)
    e.preferredLocations = `Choose up to ${MAX_PREFERRED} preferred locations.`;
  else if (preferred.some((p) => p.length > 80 || !PLACE.test(p)))
    e.preferredLocations =
      "One of the preferred locations is not a valid place name.";

  const currentCtc = v("currentCtc");
  if (currentCtc && !SALARY_BANDS.includes(currentCtc))
    e.currentCtc = "Select a salary range from the list.";
  const expectedCtc = v("expectedCtc");
  if (expectedCtc && !SALARY_BANDS.includes(expectedCtc))
    e.expectedCtc = "Select a salary range from the list.";

  const linkedinUrl = normalizeLinkedIn(v("linkedinUrl"));
  if (linkedinUrl && (linkedinUrl.length > 300 || !LINKEDIN.test(linkedinUrl)))
    e.linkedinUrl =
      "Use your profile link, like https://www.linkedin.com/in/your-name";

  const qualification = v("qualification");
  if (!qualification) e.qualification = "Select your highest qualification.";
  else if (!QUALIFICATIONS.includes(qualification))
    e.qualification = "Select a qualification from the list.";

  const university = v("university").replace(/\s+/g, " ");
  if (
    university &&
    (university.length < 2 ||
      university.length > 160 ||
      !/\p{L}/u.test(university))
  )
    e.university = "University must be 2 to 160 characters.";

  const gy = v("graduationYear");
  const year = gy === "" ? null : Number(gy);
  if (
    year !== null &&
    (!Number.isInteger(year) || year < GRADUATION_MIN || year > graduationMax())
  )
    e.graduationYear = `Choose a year between ${GRADUATION_MIN} and ${graduationMax()}.`;

  const skills = splitList(v("skills"));
  if (!skills.length) e.skills = "Add at least one skill.";
  else if (skills.length > MAX_SKILLS)
    e.skills = `Add up to ${MAX_SKILLS} skills.`;
  else if (skills.some((s) => s.length > 50 || /[<>]/.test(s)))
    e.skills = "Each skill must be under 50 characters.";

  if (opts.needConsent && raw.consent !== "on")
    e.consent =
      "Please agree so we can store your profile and share it with recruiters.";

  if (Object.keys(e).length) return { ok: false, errors: e };
  return {
    ok: true,
    data: {
      fullName,
      phone: formatPhone(v("phoneCountry"), v("phone")),
      currentTitle: currentTitle || null,
      experienceYears: experience,
      noticePeriodDays: Number(notice),
      location,
      preferredLocations: preferred,
      currentCtc: currentCtc || null,
      expectedCtc: expectedCtc || null,
      linkedinUrl: linkedinUrl || null,
      qualification,
      university: university || null,
      graduationYear: year,
      skills,
    },
  };
}

/** What autofill hands back to the form. Every field is optional; the candidate reviews before saving. */
export type CvAutofill = Partial<{
  fullName: string;
  phoneCountry: string;
  phone: string;
  currentTitle: string;
  expYears: number;
  expMonths: number;
  noticePeriodDays: number;
  location: string;
  linkedinUrl: string;
  qualification: string;
  university: string;
  graduationYear: number;
  skills: string[];
}>;
