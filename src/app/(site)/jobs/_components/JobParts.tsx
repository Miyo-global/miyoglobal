import Link from "next/link";
import { FileDrop } from "@/components/ui/FileDrop";
import { SmartForm } from "@/components/ui/SmartForm";
import { Consent, FormField, Honeypot, RoleCard, SampleBadge, StagingFormBanner } from "@/components/ui";
import { levelName, postedLabel, sectorName, typeName, type Block, type Job } from "@/lib/jobs";

/** Renders the sheet's description blocks under the page's "About the role" h2: headings become h3. */
export function JobBody({ blocks: all }: { blocks: Block[] }) {
  // A leading "Role overview" style heading repeats the section's own h2, so it is dropped.
  const blocks = all[0]?.kind === "h" && /^(role overview|job description|about the role|overview)$/i.test(all[0].text) ? all.slice(1) : all;
  return (
    <div className="jobs-body">
      {blocks.map((b, i) =>
        b.kind === "p" ? (
          <p key={i}>{b.text}</p>
        ) : b.kind === "h" ? (
          <h3 key={i} className="h4">
            {b.text}
          </h3>
        ) : (
          <ul key={i} className="dash-list">
            {b.items.map((it, k) => (
              <li key={k}>{it}</li>
            ))}
          </ul>
        ),
      )}
    </div>
  );
}

const FIELD_LABEL = { sector: "Sector", type: "Type", level: "Level" } as const;

/** Six-field spec strip. Fields derived from the title rather than stated by the source carry a quiet marker. */
export function SpecStrip({ job }: { job: Job }) {
  const d = new Set(job.derived);
  const mark = (k: "sector" | "type" | "level") => (d.has(k) ? <span className="jobs-derived-mark" aria-hidden="true">*</span> : null);
  const items: [string, React.ReactNode][] = [
    ["Reference", <span key="r" className="num">{job.ref}</span>],
    ["Sector", <>{sectorName(job.sector)}{mark("sector")}</>],
    ["Location", job.location],
    ["Type", <>{typeName(job.type)}{mark("type")}</>],
    ["Level", <>{levelName(job.level)}{mark("level")}</>],
    ["Posted", postedLabel(job.postedAt)],
  ];
  const derived = job.derived.map((k) => FIELD_LABEL[k]);
  return (
    <div className="jobs-spec-wrap">
      <dl className="jobs-spec">
        {items.map(([k, v]) => (
          <div key={k} className="jobs-spec-item">
            <dt className="mono">{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
      {derived.length > 0 && (
        <p className="small muted jobs-derived-note">
          <span aria-hidden="true">* </span>
          {derived.join(derived.length === 2 ? " and " : ", ").replace(/, ([^,]*)$/, " and $1")} inferred from the role title and description. Confirm the details with your recruiter.
        </p>
      )}
    </div>
  );
}

export function ApplyForm({ job }: { job: Job }) {
  return (
    <div className="jobs-apply-form">
      <StagingFormBanner />
      {job.isSample && (
        <p className="jobs-sample-banner" role="note">
          <SampleBadge />
          <span className="small">
            This is a sample role, so this form will not accept an application. To be considered for real roles,{" "}
            <Link className="link" href="/candidates/register">
              register your CV
            </Link>
            .
          </span>
        </p>
      )}
      <SmartForm
        endpoint="/api/candidate"
        submitLabel="Send application"
        event="job_apply_submit"
        hidden={{ kind: "apply", job: job.slug }}
        success={{ title: "Application received", text: `Thank you for applying for ${job.title}. A recruiter will review your CV and contact you if your experience fits the role.` }}
      >
        <Honeypot />
        <FormField name="name" label="Full name" required autoComplete="name" maxLength={120} />
        <FormField name="email" type="email" label="Email" required autoComplete="email" maxLength={160} />
        <FormField name="phone" type="tel" label="Phone" autoComplete="tel" maxLength={40} hint="Only if you prefer a call." />
        <FileDrop required label="CV" />
        <Consent>
          I agree that MIYO Global may use these details to consider me for this role, as described in the{" "}
          <Link className="link" href="/privacy-policy">
            privacy policy
          </Link>
          .
        </Consent>
      </SmartForm>
    </div>
  );
}

export function SimilarRoles({ jobs, title }: { jobs: Job[]; title: string }) {
  if (!jobs.length) return null;
  return (
    <section className="section-tight ground-cool jobs-similar" aria-labelledby="similar-roles">
      <div className="wrap">
        <div className="jobs-hub-head">
          <h2 id="similar-roles" className="h3">
            {title}
          </h2>
          <Link href="/jobs" className="link link-gold">
            See all roles
          </Link>
        </div>
        <div className="grid grid-3 jobs-similar-grid">
          {jobs.map((j) => (
            <RoleCard key={j.id} job={j} />
          ))}
        </div>
      </div>
    </section>
  );
}

