import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { ApplySection } from "@/components/apply/ApplySection";
import { PRIVACY_SECTIONS } from "@/components/legal/privacy-sections";
import { Breadcrumb } from "@/components/marketing/Breadcrumb";
import { BTN_PRIMARY, BTN_SECONDARY, CONTAINER, EYEBROW, H2 } from "@/components/marketing/styles";
import { toRole } from "@/components/referrals/types";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
import { getBoard, SHOW_SAMPLE_JOBS } from "@/server/job-board";

const def: PageDef = {
  path: "/apply",
  // 47 characters
  title: "Apply for Open Roles | MIYO Global Careers",
  // 150 characters
  description: "Browse open roles with MIYO Global's enterprise clients in India and the UAE, and apply in minutes with your CV, or send it for future roles that fit.",
  crumbs: [{ name: "Apply", href: "/apply" }],
  og: { title: "Find your next role.", eyebrow: "Apply" },
};

export const metadata = defineMeta(def);
// Rendered per request; the sheet read itself is cached for 5 minutes (src/server/jobs.ts).
export const dynamic = "force-dynamic";

const STEPS = [
  ["Apply", "Pick an open role, add your details and attach your CV. It takes a few minutes."],
  ["Screen", "A recruiter reviews your profile against the role. If it fits, they contact you by email to talk it through."],
  ["Interview", "We prepare you for the client's interviews and keep you posted at each stage."],
] as const;

export default async function ApplyPage() {
  const board = await getBoard();
  const roles = board.jobs.map((j) => toRole(j, SHOW_SAMPLE_JOBS));

  return (
    <>
      <JsonLd data={pageGraph(def)} />

      <section className="bg-surface py-section border-b border-outline-variant" aria-labelledby="apply-title">
        <div className={`${CONTAINER} flex flex-col gap-5`}>
          <Breadcrumb current="Apply" />
          <span className={EYEBROW}>Apply</span>
          <h1 id="apply-title" className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface text-balance">
            Find your next role
          </h1>
          <p className="font-body text-body-lg text-on-surface-variant max-w-prose text-pretty">
            We hire for enterprise clients and capability centres across India and the UAE. Browse the open roles, read the full description, and apply with your CV.
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2">
            <a href="#apply-form" className={BTN_PRIMARY}>
              See open roles
            </a>
            <Link href="/referrals" className={BTN_SECONDARY}>
              Refer someone instead
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-surface-container-low py-section border-b border-outline-variant" aria-labelledby="apply-steps">
        <div className={`${CONTAINER} flex flex-col gap-8`}>
          <div className="flex flex-col gap-2">
            <span className={EYEBROW}>How it works</span>
            <h2 id="apply-steps" className={H2}>
              What happens after you apply
            </h2>
          </div>
          <ol className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="h-full p-6 rounded-lg bg-surface border border-outline-variant flex flex-col gap-3">
                <span aria-hidden="true" className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-on-primary font-label text-label-sm">
                  {i + 1}
                </span>
                <h3 className="font-headline text-title-lg text-on-surface">
                  <span className="sr-only">Step {i + 1}: </span>
                  {title}
                </h3>
                <p className="font-body text-body-sm text-on-surface-variant">{text}</p>
              </li>
            ))}
          </ol>
          <p className="font-body text-body-sm text-on-surface-variant">MIYO Global never charges candidates a fee to apply, interview or be placed.</p>
        </div>
      </section>

      <section id="apply-form" className="bg-surface py-section" aria-label="Open roles and application form">
        <ApplySection
          roles={roles}
          live={board.live}
          privacy={PRIVACY_SECTIONS.map((s) => (
            <section key={s.id} className="flex flex-col gap-1.5">
              <h3 className="font-headline text-title-md text-on-surface">{s.heading}</h3>
              {s.body}
            </section>
          ))}
        />
      </section>
    </>
  );
}
