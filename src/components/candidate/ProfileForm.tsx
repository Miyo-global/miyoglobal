"use client";

import Link from "next/link";
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { saveProfile, type ProfileFormState } from "@/app/candidate/actions";
import {
  DOC_KIND,
  fmtDate,
  type PortalDocument,
  type Profile,
} from "@/lib/portal";
import {
  CITIES,
  COUNTRIES,
  DESIGNATIONS,
  EXPERIENCE_MONTHS,
  EXPERIENCE_YEARS,
  MAX_PREFERRED,
  MAX_SKILLS,
  NOTICE_PERIODS,
  PREFERRED_EXTRA,
  QUALIFICATIONS,
  SALARY_BANDS,
  SKILLS,
  UNIVERSITIES,
  countryByIso,
  fromExperience,
  graduationYears,
  parsePhone,
} from "@/lib/profile-options";
import {
  PROFILE_INPUTS,
  validateProfile,
  type FieldErrors,
} from "@/lib/profile-schema";
import { MAX_RESUME_BYTES } from "@/lib/resume";
import { CvAutofillCard, mergeAutofill, type CvAutofill } from "./CvAutofill";
import { TagInput } from "./TagInput";

const BASE =
  "w-full px-3.5 py-2.5 rounded-DEFAULT bg-surface border text-body-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/30";
const ctl = (bad?: string) =>
  `${BASE} ${bad ? "border-error" : "border-outline-variant"}`;
const section =
  "p-6 rounded-lg bg-surface border border-outline-variant flex flex-col gap-5";
const h2 =
  "font-headline text-title-lg text-on-surface pb-2 border-b border-outline-variant";
const fid = (n: string) => `pf-${n}`;

/** Label, control and inline error, wired up for screen readers. */
function Field({
  name,
  label,
  required,
  hint,
  error,
  children,
  className = "",
}: {
  name: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      <label
        htmlFor={fid(name)}
        className="font-label text-label-md text-on-surface"
      >
        {label}
        {required ? (
          <span className="text-error" aria-hidden="true">
            {" "}
            *
          </span>
        ) : (
          <span className="text-on-surface-variant font-normal">
            {" "}
            (optional)
          </span>
        )}
      </label>
      {children}
      {error ? (
        <p
          id={`${fid(name)}-err`}
          className="font-body text-body-sm text-error"
        >
          {error}
        </p>
      ) : hint ? (
        <p
          id={`${fid(name)}-hint`}
          className="font-body text-body-sm text-on-surface-variant"
        >
          {hint}
        </p>
      ) : null}
    </div>
  );
}
const aria = (name: string, error?: string, hint?: boolean) => ({
  id: fid(name),
  name,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error
    ? `${fid(name)}-err`
    : hint
      ? `${fid(name)}-hint`
      : undefined,
});

function fileError(f: File | null): string | undefined {
  if (!f || f.size === 0) return undefined;
  if (!/\.(pdf|docx)$/i.test(f.name)) return "Upload a PDF or DOCX file.";
  if (f.size > MAX_RESUME_BYTES) return "The file is larger than 3 MB.";
  return undefined;
}

/** Candidate profile: job-portal style picklists and typeahead, validated as you go and again on the server. */
export function ProfileForm({
  profile: saved,
  documents,
  autofill = false,
}: {
  profile: Profile;
  documents: PortalDocument[];
  /** Show "Autofill from your CV" (only when OPENROUTER_API_KEY or OPENAI_API_KEY is set). */
  autofill?: boolean;
}) {
  // Values read from a CV replace the saved ones as the form's starting values; the form remounts to show them.
  const [fill, setFill] = useState<{
    version: number;
    fields: CvAutofill;
    file: File;
  } | null>(null);
  const profile = fill ? mergeAutofill(saved, fill.fields) : saved;
  const [state, action, pending] = useActionState<ProfileFormState, FormData>(
    saveProfile,
    null,
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const tried = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const needConsent = !profile.consentAt;

  const phone = parsePhone(profile.phone);
  const [country, setCountry] = useState(phone.iso);
  const [filledFrom, setFilledFrom] = useState(fill?.version);
  if (fill && filledFrom !== fill.version) {
    setFilledFrom(fill.version);
    setCountry(phone.iso);
  }
  // After an autofill remount, attach the same CV to the upload field so saving stores it.
  useEffect(() => {
    if (!fill || !formRef.current) return;
    const input = formRef.current.elements.namedItem(
      "document",
    ) as HTMLInputElement | null;
    const kind = formRef.current.elements.namedItem(
      "documentKind",
    ) as HTMLSelectElement | null;
    if (input) {
      const dt = new DataTransfer();
      dt.items.add(fill.file);
      input.files = dt.files;
    }
    if (kind) kind.value = "cv";
  }, [fill]);
  const c = countryByIso(country);
  const exp = fromExperience(profile.experienceYears);
  const hasCv = documents.some((d) => d.kind === "cv");
  const years = graduationYears();

  const check = (form: HTMLFormElement): FieldErrors => {
    const data = new FormData(form);
    const raw = Object.fromEntries(
      PROFILE_INPUTS.map((k) => [
        k,
        typeof data.get(k) === "string" ? (data.get(k) as string) : "",
      ]),
    );
    const r = validateProfile(raw, { needConsent });
    const e: FieldErrors = r.ok ? {} : { ...r.errors };
    const doc = fileError(data.get("document") as File | null);
    if (doc) e.document = doc;
    return e;
  };
  const revalidate = () => {
    if (tried.current && formRef.current) setErrors(check(formRef.current));
  };

  // A new server result replaces the client-side errors (adjusting state during render, not in an effect).
  const [seen, setSeen] = useState(state);
  if (state !== seen) {
    setSeen(state);
    setErrors(state?.fieldErrors ?? {});
  }
  useEffect(() => {
    if (!state) return;
    const first = state.fieldErrors && Object.keys(state.fieldErrors)[0];
    if (first) document.getElementById(fid(first))?.focus();
    else
      window.scrollTo({
        top: 0,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? "auto"
          : "smooth",
      });
  }, [state]);

  const count = Object.keys(errors).length;

  return (
    <>
      {state?.notice && !count ? (
        <div
          role="status"
          className="p-4 rounded-DEFAULT bg-success-container border border-success text-on-success-container font-body text-body-sm"
        >
          {state.notice}
        </div>
      ) : null}
      {count ? (
        <p
          role="alert"
          className="p-3 rounded-DEFAULT bg-error-container text-on-error-container font-body text-body-sm"
        >
          Please fix{" "}
          {count === 1
            ? "the highlighted field"
            : `the ${count} highlighted fields`}{" "}
          below.
        </p>
      ) : state?.error && !state.fieldErrors ? (
        <p
          role="alert"
          className="p-3 rounded-DEFAULT bg-error-container text-on-error-container font-body text-body-sm"
        >
          {state.error}
        </p>
      ) : null}

      {autofill ? (
        <CvAutofillCard
          onFilled={(fields, file) => {
            tried.current = false;
            setErrors({});
            setFill((f) => ({ version: (f?.version ?? 0) + 1, fields, file }));
          }}
        />
      ) : null}

      <form
        key={fill?.version ?? 0}
        ref={formRef}
        noValidate
        onChange={revalidate}
        onSubmit={(e) => {
          e.preventDefault();
          tried.current = true;
          const form = e.currentTarget;
          const found = check(form);
          setErrors(found);
          const first = Object.keys(found)[0];
          if (first) {
            document.getElementById(fid(first))?.focus();
            return;
          }
          const data = new FormData(form);
          startTransition(() => action(data));
        }}
        className="flex flex-col gap-6"
      >
        <p className="font-body text-body-sm text-on-surface-variant">
          Fields marked <span className="text-error">*</span> are required.
        </p>

        <section className={section}>
          <h2 className={h2}>Personal Details</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Field
              name="fullName"
              label="Full name"
              required
              error={errors.fullName}
            >
              <input
                {...aria("fullName", errors.fullName)}
                autoComplete="name"
                maxLength={120}
                defaultValue={profile.fullName}
                className={ctl(errors.fullName)}
              />
            </Field>
            <Field
              name="email"
              label="Email"
              required
              hint="This is the email you sign in with."
            >
              <input
                {...aria("email", undefined, true)}
                type="email"
                readOnly
                defaultValue={profile.email}
                className={`${ctl()} bg-surface-container-low text-on-surface-variant`}
              />
            </Field>
            <Field
              name="phone"
              label="Mobile number"
              required
              error={errors.phone}
              hint={
                c
                  ? `${c.min === c.max ? c.min : `${c.min}-${c.max}`} digits after +${c.dial}`
                  : undefined
              }
            >
              <div className="flex gap-2">
                <select
                  name="phoneCountry"
                  aria-label="Country code"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  autoComplete="tel-country-code"
                  className={`${ctl(errors.phone)} w-auto max-w-[9.5rem] shrink-0`}
                >
                  <optgroup label="Popular">
                    {COUNTRIES.popular.map((x) => (
                      <option key={x.iso} value={x.iso}>
                        {x.iso} +{x.dial}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="All countries">
                    {COUNTRIES.others.map((x) => (
                      <option key={x.iso} value={x.iso}>
                        {x.name} +{x.dial}
                      </option>
                    ))}
                  </optgroup>
                </select>
                <input
                  {...aria("phone", errors.phone, true)}
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={16}
                  placeholder={
                    country === "IN" ? "98765 43210" : "Mobile number"
                  }
                  defaultValue={phone.national}
                  onInput={(e) => {
                    const t = e.currentTarget;
                    t.value = t.value.replace(/[^\d\s-]/g, "");
                  }}
                  className={`${ctl(errors.phone)} flex-1 min-w-0`}
                />
              </div>
            </Field>
            <Field
              name="linkedinUrl"
              label="LinkedIn profile"
              error={errors.linkedinUrl}
              hint="For example https://www.linkedin.com/in/your-name"
            >
              <input
                {...aria("linkedinUrl", errors.linkedinUrl, true)}
                type="url"
                inputMode="url"
                maxLength={300}
                placeholder="linkedin.com/in/your-name"
                defaultValue={profile.linkedinUrl ?? ""}
                className={ctl(errors.linkedinUrl)}
              />
            </Field>
            <Field
              name="location"
              label="Current city"
              required
              error={errors.location}
              hint="Start typing to pick from the list, or type your own."
            >
              <input
                {...aria("location", errors.location, true)}
                list="pf-cities"
                autoComplete="address-level2"
                maxLength={80}
                placeholder="e.g. Hyderabad"
                defaultValue={profile.location ?? ""}
                className={ctl(errors.location)}
              />
            </Field>
            <Field
              name="preferredLocations"
              label="Preferred work locations"
              error={errors.preferredLocations}
              hint={`Up to ${MAX_PREFERRED}. Press Enter after each one.`}
            >
              <TagInput
                name="preferredLocations"
                id={fid("preferredLocations")}
                defaultValue={profile.preferredLocations}
                suggestions={[...PREFERRED_EXTRA, ...CITIES]}
                max={MAX_PREFERRED}
                maxLength={80}
                placeholder="e.g. Bengaluru, Remote"
                invalid={!!errors.preferredLocations}
                describedBy={
                  errors.preferredLocations
                    ? `${fid("preferredLocations")}-err`
                    : `${fid("preferredLocations")}-hint`
                }
                onChange={revalidate}
              />
            </Field>
          </div>
          <datalist id="pf-cities">
            {CITIES.map((x) => (
              <option key={x} value={x} />
            ))}
          </datalist>
        </section>

        <section className={section}>
          <h2 className={h2}>Work Experience</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <Field
              name="expYears"
              label="Total experience"
              required
              error={errors.expYears}
              hint="Choose 0 years 0 months if you are a fresher."
            >
              <div className="flex gap-2">
                <select
                  {...aria("expYears", errors.expYears, true)}
                  defaultValue={exp ? String(exp.years) : ""}
                  className={ctl(errors.expYears)}
                >
                  <option value="" disabled>
                    Years
                  </option>
                  {EXPERIENCE_YEARS.map((y) => (
                    <option key={y} value={y}>
                      {y === 1 ? "1 year" : `${y} years`}
                    </option>
                  ))}
                  <option value="31">30+ years</option>
                </select>
                <select
                  name="expMonths"
                  aria-label="Months of experience"
                  defaultValue={exp ? String(exp.months) : "0"}
                  className={ctl(errors.expYears)}
                >
                  {EXPERIENCE_MONTHS.map((m) => (
                    <option key={m} value={m}>
                      {m === 1 ? "1 month" : `${m} months`}
                    </option>
                  ))}
                </select>
              </div>
            </Field>
            <Field
              name="currentTitle"
              label="Current designation"
              error={errors.currentTitle}
              hint="Required if you have work experience."
            >
              <input
                {...aria("currentTitle", errors.currentTitle, true)}
                list="pf-designations"
                maxLength={120}
                autoComplete="organization-title"
                placeholder="e.g. Oracle HCM Consultant"
                defaultValue={profile.currentTitle ?? ""}
                className={ctl(errors.currentTitle)}
              />
              <datalist id="pf-designations">
                {DESIGNATIONS.map((x) => (
                  <option key={x} value={x} />
                ))}
              </datalist>
            </Field>
            <Field
              name="noticePeriodDays"
              label="Notice period"
              required
              error={errors.noticePeriodDays}
            >
              <select
                {...aria("noticePeriodDays", errors.noticePeriodDays)}
                defaultValue={
                  profile.noticePeriodDays != null &&
                  NOTICE_PERIODS.some(([d]) => d === profile.noticePeriodDays)
                    ? String(profile.noticePeriodDays)
                    : ""
                }
                className={ctl(errors.noticePeriodDays)}
              >
                <option value="" disabled>
                  Select notice period
                </option>
                {NOTICE_PERIODS.map(([d, l]) => (
                  <option key={d} value={d}>
                    {l}
                  </option>
                ))}
              </select>
            </Field>
            <div className="hidden md:block" />
            <Field
              name="currentCtc"
              label="Current annual salary (CTC)"
              error={errors.currentCtc}
              hint="In lakhs per annum (LPA)."
            >
              <select
                {...aria("currentCtc", errors.currentCtc, true)}
                defaultValue={
                  profile.currentCtc &&
                  SALARY_BANDS.includes(profile.currentCtc)
                    ? profile.currentCtc
                    : ""
                }
                className={ctl(errors.currentCtc)}
              >
                <option value="">Select range</option>
                {SALARY_BANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              name="expectedCtc"
              label="Expected annual salary (CTC)"
              error={errors.expectedCtc}
              hint="In lakhs per annum (LPA)."
            >
              <select
                {...aria("expectedCtc", errors.expectedCtc, true)}
                defaultValue={
                  profile.expectedCtc &&
                  SALARY_BANDS.includes(profile.expectedCtc)
                    ? profile.expectedCtc
                    : ""
                }
                className={ctl(errors.expectedCtc)}
              >
                <option value="">Select range</option>
                {SALARY_BANDS.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </section>

        <section className={section}>
          <h2 className={h2}>Education &amp; Skills</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <Field
              name="qualification"
              label="Highest qualification"
              required
              error={errors.qualification}
            >
              <select
                {...aria("qualification", errors.qualification)}
                defaultValue={
                  profile.qualification &&
                  QUALIFICATIONS.includes(profile.qualification)
                    ? profile.qualification
                    : ""
                }
                className={ctl(errors.qualification)}
              >
                <option value="" disabled>
                  Select qualification
                </option>
                {QUALIFICATIONS.map((q) => (
                  <option key={q} value={q}>
                    {q}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              name="university"
              label="University / institute"
              error={errors.university}
            >
              <input
                {...aria("university", errors.university)}
                list="pf-universities"
                maxLength={160}
                placeholder="Start typing…"
                defaultValue={profile.university ?? ""}
                className={ctl(errors.university)}
              />
              <datalist id="pf-universities">
                {UNIVERSITIES.map((x) => (
                  <option key={x} value={x} />
                ))}
              </datalist>
            </Field>
            <Field
              name="graduationYear"
              label="Year of passing"
              error={errors.graduationYear}
            >
              <select
                {...aria("graduationYear", errors.graduationYear)}
                defaultValue={
                  profile.graduationYear &&
                  years.includes(profile.graduationYear)
                    ? String(profile.graduationYear)
                    : ""
                }
                className={ctl(errors.graduationYear)}
              >
                <option value="">Select year</option>
                {years.map((y) => (
                  <option key={y} value={y}>
                    {y}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field
            name="skills"
            label="Key skills"
            required
            error={errors.skills}
            hint={`Pick from suggestions or type your own and press Enter. Up to ${MAX_SKILLS}.`}
          >
            <TagInput
              name="skills"
              id={fid("skills")}
              defaultValue={profile.skills}
              suggestions={SKILLS}
              max={MAX_SKILLS}
              placeholder="e.g. Oracle HCM Cloud, SQL, Java"
              invalid={!!errors.skills}
              describedBy={
                errors.skills ? `${fid("skills")}-err` : `${fid("skills")}-hint`
              }
              onChange={revalidate}
            />
          </Field>
        </section>

        <section className={section}>
          <h2 className={h2}>Documents</h2>
          {documents.length ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {documents.map((d) => (
                <div
                  key={d.id}
                  className="p-4 rounded-DEFAULT bg-surface-container-low border border-outline-variant flex items-center justify-between gap-3"
                >
                  <div>
                    <a
                      href={`/candidate/documents/${encodeURIComponent(d.id)}`}
                      className="font-label text-label-md text-on-surface hover:underline break-all"
                    >
                      {d.name}
                    </a>
                    <p className="font-body text-body-sm text-on-surface-variant">
                      {DOC_KIND[d.kind] ?? d.kind} · Uploaded{" "}
                      {fmtDate(d.uploadedAt)}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-success-container text-on-success-container font-label text-label-sm capitalize">
                    {d.status}
                  </span>
                </div>
              ))}
            </div>
          ) : null}
          <div className="grid grid-cols-1 md:grid-cols-[14rem_1fr] gap-5 items-start">
            <Field name="documentKind" label="Document type">
              <select
                id={fid("documentKind")}
                name="documentKind"
                defaultValue={hasCv ? "cover_letter" : "cv"}
                className={ctl()}
              >
                <option value="cv">CV / Resume</option>
                <option value="cover_letter">Cover letter</option>
                <option value="certificate">Certificate</option>
              </select>
            </Field>
            <Field
              name="document"
              label={hasCv ? "Upload a new document" : "Upload your CV"}
              error={errors.document}
              hint="PDF or DOCX, up to 3 MB."
            >
              <input
                {...aria("document", errors.document, true)}
                type="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className={`${ctl(errors.document)} file:mr-3 file:px-3 file:py-1.5 file:rounded-DEFAULT file:border-0 file:bg-primary file:text-on-primary file:font-label cursor-pointer`}
              />
            </Field>
          </div>
        </section>

        <section className={section}>
          <h2 className={h2}>Privacy</h2>
          {needConsent ? (
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor={fid("consent")}
                className="flex items-start gap-3 font-body text-body-sm text-on-surface"
              >
                <input
                  id={fid("consent")}
                  name="consent"
                  type="checkbox"
                  aria-invalid={errors.consent ? true : undefined}
                  aria-describedby={
                    errors.consent ? `${fid("consent")}-err` : undefined
                  }
                  className="mt-0.5 w-4 h-4 accent-primary shrink-0"
                />
                <span>
                  I agree that MIYO Global may store my profile, CV and
                  application history and share them with its recruiters and
                  hiring clients to consider me for jobs, as described in the{" "}
                  <Link
                    href="/privacy-policy"
                    target="_blank"
                    className="underline"
                  >
                    Privacy Policy
                  </Link>
                  . I can ask for my data to be corrected or deleted at any
                  time.
                  <span className="text-error" aria-hidden="true">
                    {" "}
                    *
                  </span>
                </span>
              </label>
              {errors.consent ? (
                <p
                  id={`${fid("consent")}-err`}
                  className="font-body text-body-sm text-error"
                >
                  {errors.consent}
                </p>
              ) : null}
            </div>
          ) : (
            <p className="font-body text-body-sm text-on-surface-variant">
              You agreed to the{" "}
              <Link href="/privacy-policy" className="underline">
                Privacy Policy
              </Link>{" "}
              on {fmtDate(profile.consentAt!)}. To have your data corrected or
              deleted,{" "}
              <Link href="/contact" className="underline">
                contact us
              </Link>
              .
            </p>
          )}
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={pending}
            className="px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90 disabled:opacity-60"
          >
            {pending ? "Saving…" : "Save Profile"}
          </button>
        </div>
      </form>
    </>
  );
}
