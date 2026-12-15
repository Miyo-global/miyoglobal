import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PolicyButton, PolicyModal } from "@/components/referrals/PolicyModal";
import { ReferralSection } from "@/components/referrals/ReferralSection";
import { toRole } from "@/components/referrals/types";
import { referralsSection } from "@/cms/sections";
import { cmsMeta, pageGraph, type PageDef } from "@/lib/meta";
import { getContent } from "@/server/cms";
import { SignInPrompt } from "@/components/candidate/SignInPrompt";
import { needsSignIn, portalEnabled } from "@/server/candidates";
import { getBoard } from "@/server/job-board";

const def: PageDef = {
  path: "/referrals",
  title: "Refer a Candidate and Earn a Referral Reward | MIYO Global",
  description: "Refer a candidate for an open MIYO Global mandate. Pick the role, add their CV, and when they are hired and onboarded you earn a ₹15,000 referral reward.",
  crumbs: [{ name: "Referrals", href: "/referrals" }],
  og: { title: "Refer talent. Earn ₹15,000.", eyebrow: "Referral program" },
};

export async function generateMetadata() {
  return cmsMeta(def, (await getContent(referralsSection)).seo);
}
// The sheet is cached for 5 minutes (src/server/jobs.ts); the page follows it.
// Rendered per request; the sheet read itself is cached for 5 minutes (src/server/jobs.ts), so a build-time outage never sticks.
export const dynamic = "force-dynamic";

const btnPrimary = "inline-flex items-center justify-center px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change";
const btnSecondary = "inline-flex items-center justify-center px-6 py-3 rounded-DEFAULT bg-surface text-on-surface border border-outline-variant font-label text-label-lg hover:bg-surface-container-low transition-colors duration-state-change";

export default async function ReferralsPage() {
  const [board, gated, c] = await Promise.all([getBoard(), needsSignIn(), getContent(referralsSection)]);
  const roles = board.jobs.map((j) => toRole(j, portalEnabled()));

  return (
    <>
      <JsonLd data={pageGraph({ ...def, title: c.seo.title, description: c.seo.description })} />

      {/* Hero */}
      <section className="bg-surface py-section border-b border-outline-variant" aria-labelledby="referrals-title">
        <div className="max-w-7xl mx-auto px-6 lg:px-8">
          <div className="flex flex-col gap-5">
            <nav aria-label="Breadcrumb" className="font-body text-body-sm text-on-surface-variant">
              <ol className="flex items-center gap-2">
                <li>
                  <Link href="/" className="hover:text-on-surface">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <span aria-current="page" className="text-on-surface">
                    Referrals
                  </span>
                </li>
              </ol>
            </nav>
            <span className="font-label text-label-sm uppercase text-on-surface-variant">{c.hero.eyebrow}</span>
            <h1 id="referrals-title" className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface">
              {c.hero.title}
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant">{c.hero.lead}</p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a href="#referral-form" className={btnPrimary}>
                {c.hero.cta}
              </a>
              <PolicyButton className={btnSecondary}>{c.hero.policyButton}</PolicyButton>
            </div>
          </div>
        </div>
      </section>

      {/* Policy at a glance and how it works */}
      <section id="referral-policy" className="bg-surface-container-low py-section border-b border-outline-variant" aria-labelledby="policy-heading">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 flex flex-col gap-5">
            <span className="font-label text-label-sm uppercase text-on-surface-variant">{c.policy.eyebrow}</span>
            <h2 id="policy-heading" className="font-headline text-headline-md-mobile lg:text-headline-md text-on-surface">
              {c.policy.title}
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">{c.policy.lead}</p>
            <div className="rounded-lg bg-surface border border-outline-variant overflow-hidden">
              <h3 className="px-6 py-4 bg-surface-container border-b border-outline-variant font-headline text-title-md text-on-surface">{c.policy.tableTitle}</h3>
              <dl className="divide-y divide-outline-variant font-body text-body-sm">
                {c.policy.rows.map(({ label: k, value: v }) => (
                  <div key={k} className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <dt className="text-on-surface-variant">{k}</dt>
                    <dd className="font-semibold text-on-surface text-right tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-6">
            <h3 className="font-label text-label-sm uppercase text-on-surface-variant">{c.how.title}</h3>
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
              {c.how.steps.map(({ title, text }, i) => (
                <li key={title} className="h-full p-6 rounded-lg bg-surface border border-outline-variant flex flex-col gap-3">
                  <span aria-hidden="true" className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-primary text-on-primary font-label text-label-sm">
                    {i + 1}
                  </span>
                  <h4 className="font-headline text-title-lg text-on-surface">
                    <span className="sr-only">Step {i + 1}: </span>
                    {title}
                  </h4>
                  <p className="font-body text-body-sm text-on-surface-variant">{text}</p>
                </li>
              ))}
            </ol>
            <p className="font-body text-body-sm text-on-surface-variant">
              {c.how.note}{" "}
              <PolicyButton className="font-semibold text-primary underline underline-offset-4 hover:no-underline">Read the full Referral Policy 2026</PolicyButton>.
            </p>
          </div>
        </div>
      </section>

      {/* Open mandates and the referral form */}
      <section id="referral-form" className="bg-surface py-section border-b border-outline-variant" aria-label="Submit a referral">
        {gated ? <SignInPrompt next="/referrals#referral-form" text="Sign in with Google or your email to refer a candidate and track your referrals." /> : <ReferralSection roles={roles} live={board.live} />}
      </section>

      {/* Closing CTA */}
      <section className="bg-surface-container-low py-section" aria-labelledby="hiring-cta">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7 flex flex-col gap-4">
            <span className="font-label text-label-sm uppercase text-on-surface-variant">{c.employers.eyebrow}</span>
            <h2 id="hiring-cta" className="font-headline text-headline-md-mobile lg:text-headline-md text-on-surface">
              {c.employers.title}
            </h2>
            <p className="font-body text-body-lg text-on-surface-variant">{c.employers.text}</p>
          </div>
          <div className="lg:col-span-5 flex flex-wrap gap-4 lg:justify-end">
            <Link href="/contact" data-event="cta_lets_talk" className={btnPrimary}>
              Let&apos;s Talk
            </Link>
            <Link href="/staffing-solutions" className={btnSecondary}>
              Staffing solutions
            </Link>
          </div>
        </div>
      </section>

      <PolicyModal />
    </>
  );
}
