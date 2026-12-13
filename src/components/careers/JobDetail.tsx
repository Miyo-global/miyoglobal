import Link from "next/link";
import { CopyLink } from "@/components/careers/CopyLink";
import { Icon } from "@/components/ui/Icon";
import { postedLabel, sectorName, typeName } from "@/lib/jobs";
import { getJob } from "@/server/job-board";

const day = (iso: string | null) => (iso ? postedLabel(iso.slice(0, 10)) : null);

/** The board's job, folded into what the page shows. */
export async function loadJobView(slug: string) {
  const job = await getJob(slug);
  if (!job) return null;
  const type = job.type === "not-stated" ? null : job.type;
  return {
    job,
    overview: job.body,
    responsibilities: job.responsibilities,
    requirements: job.requirements,
    city: job.location,
    place: job.location,
    workMode: job.workMode ?? null,
    type: type ? typeName(type) : null,
    experience: null as string | null,
    department: job.department || sectorName(job.sector),
    posted: day(job.postedAt),
    closing: null as string | null,
  };
}


export type JobView = NonNullable<Awaited<ReturnType<typeof loadJobView>>>;

function List({ items }: { items: string[] }) {
  return (
    <ul className="list-disc pl-5 flex flex-col gap-2 font-body text-body-md text-on-surface-variant">
      {items.map((i, n) => (
        <li key={n}>{i}</li>
      ))}
    </ul>
  );
}


/** Job details with the apply panel. `base` is /careers on the public site and /candidate/jobs inside the portal, so links stay where the visitor is. */
export function JobDetail({ v, base, crumb, referHref, applied = null }: { v: JobView; base: string; crumb: string; referHref: string; applied?: string | null }) {
  const { job } = v;
  const apply = `${base}/${job.slug}/apply`;
  const facts = [
    ["Reference ID", job.ref],
    ["Department", v.department],
    ["Location", v.city],
    ["Employment Type", v.type],
    ["Closing Date", v.closing],
  ].filter((f): f is [string, string] => Boolean(f[1]));

  return (
    <div className="bg-surface-container-low py-section">
      <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        <div className="lg:col-span-8 flex flex-col gap-8">
          <div className="p-8 rounded-lg bg-surface border border-outline-variant flex flex-col gap-4">
            <nav aria-label="Breadcrumb" className="font-body text-body-sm text-on-surface-variant">
              <ol className="flex items-center gap-2">
                <li>
                  <Link href={base} className="hover:text-on-surface">
                    {crumb}
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <span aria-current="page" className="text-on-surface">
                    ID {job.ref}
                  </span>
                </li>
              </ol>
            </nav>
            <div className="flex flex-wrap items-center gap-3">
              <span className="px-3 py-1 rounded-full bg-primary-container text-on-primary-container font-label text-label-sm">JOB ID: {job.ref}</span>
              {v.posted && <span className="font-body text-body-sm text-on-surface-variant">Posted {v.posted}</span>}
            </div>
            <h1 className="font-headline text-headline-lg-mobile lg:text-headline-md text-on-surface">{job.title}</h1>
            <div className="flex flex-wrap gap-4 font-body text-body-sm text-on-surface-variant pt-2 border-t border-outline-variant">
              <span className="inline-flex items-center gap-1.5">
                <Icon name="location_on" className="size-[18px]" /> {v.place}
                {v.workMode && ` (${v.workMode})`}
              </span>
              {v.type && (
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="work" className="size-[18px]" /> {v.type}
                </span>
              )}
              {v.experience && (
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="schedule" className="size-[18px]" /> {v.experience}
                </span>
              )}
            </div>
          </div>

          <div className="p-8 rounded-lg bg-surface border border-outline-variant flex flex-col gap-6">
            {v.overview.length > 0 && (
              <section className="flex flex-col gap-3">
                <h2 className="font-headline text-title-lg text-on-surface">Role Overview</h2>
                {v.overview.map((b, i) =>
                  b.kind === "ul" ? (
                    <List key={i} items={b.items} />
                  ) : (
                    <p key={i} className={`font-body text-body-md ${b.kind === "h" ? "text-on-surface font-semibold" : "text-on-surface-variant"}`}>
                      {b.text}
                    </p>
                  ),
                )}
              </section>
            )}
            {v.responsibilities.length > 0 && (
              <section className="flex flex-col gap-3 pt-4 border-t border-outline-variant first:pt-0 first:border-t-0">
                <h2 className="font-headline text-title-lg text-on-surface">Key Responsibilities</h2>
                <List items={v.responsibilities} />
              </section>
            )}
            {v.requirements.length > 0 && (
              <section className="flex flex-col gap-3 pt-4 border-t border-outline-variant first:pt-0 first:border-t-0">
                <h2 className="font-headline text-title-lg text-on-surface">Required Qualifications &amp; Skills</h2>
                <List items={v.requirements} />
              </section>
            )}
          </div>
        </div>

        <aside className="lg:col-span-4 flex flex-col gap-6 lg:sticky lg:top-28">
          <div className="p-6 rounded-lg bg-surface border border-outline-variant flex flex-col gap-4">
            {applied ? (
              <>
                <h2 className="font-headline text-title-lg text-on-surface inline-flex items-center gap-2">
                  <Icon name="check_circle" className="size-6 text-success" /> You applied
                </h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Application ID <strong className="text-on-surface tabular-nums">{applied}</strong>. Our recruitment team will contact you if your profile fits.
                </p>
                <Link href="/candidate#applications" className="w-full inline-flex items-center justify-center px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90">
                  View My Applications
                </Link>
              </>
            ) : (
              <>
                <h2 className="font-headline text-title-lg text-on-surface">Apply for this role</h2>
                <p className="font-body text-body-sm text-on-surface-variant">
                  Your application is tracked under Job ID <strong className="text-on-surface">{job.ref}</strong> in the MIYO Global Candidate Portal.
                </p>
                <Link href={apply} className="w-full inline-flex items-center justify-center px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90">
                  Apply Now
                </Link>
              </>
            )}
            <Link
              href={referHref}
              className="w-full inline-flex items-center justify-center px-6 py-3 rounded-DEFAULT bg-surface text-on-surface border border-outline-variant font-label text-label-md hover:bg-surface-container-low"
            >
              Refer Someone (Earn ₹15,000)
            </Link>
            <CopyLink jobRef={job.ref} />
          </div>
          <div className="p-6 rounded-lg bg-surface border border-outline-variant flex flex-col gap-3 font-body text-body-sm">
            {facts.map(([k, val]) => (
              <div key={k} className="flex justify-between gap-4">
                <span className="text-on-surface-variant">{k}</span>
                <span className="font-semibold text-on-surface text-right">{val}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}
