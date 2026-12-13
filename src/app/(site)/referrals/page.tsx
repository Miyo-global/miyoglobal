import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { PolicyButton, PolicyModal } from "@/components/referrals/PolicyModal";
import { ReferralSection } from "@/components/referrals/ReferralSection";
import { toRole } from "@/components/referrals/types";
import { defineMeta, pageGraph, type PageDef } from "@/lib/meta";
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

export const metadata = defineMeta(def);
// The sheet is cached for 5 minutes (src/server/jobs.ts); the page follows it.
// Rendered per request; the sheet read itself is cached for 5 minutes (src/server/jobs.ts), so a build-time outage never sticks.
export const dynamic = "force-dynamic";

const POLICY = [
  ["Reward amount", "₹15,000 (subject to TDS)"],
  ["Profile validity", "90 days from submission"],
  ["Payout timeline", "45 days from onboarding"],
  ["Payment mode", "NEFT / IMPS bank transfer"],
  ["Manager approval", "Required before payout"],
] as const;

const STEPS = [
  ["Submit", "Send us your details, the candidate's details, and their resume against an open mandate."],
  ["Screen", "The candidate goes through our standard evaluation. Being referred does not skip a step or guarantee selection."],
  ["Onboard", "Your candidate is hired and joins the team. The hiring manager signs off on the referral payout."],
  ["Get paid", "₹15,000 by NEFT or IMPS within 45 days of onboarding, subject to TDS."],
] as const;

const btnPrimary = "inline-flex items-center justify-center px-6 py-3 rounded-DEFAULT bg-primary text-on-primary font-label text-label-lg hover:opacity-90 transition-opacity duration-state-change";
const btnSecondary = "inline-flex items-center justify-center px-6 py-3 rounded-DEFAULT bg-surface text-on-surface border border-outline-variant font-label text-label-lg hover:bg-surface-container-low transition-colors duration-state-change";

export default async function ReferralsPage() {
  const [board, gated] = await Promise.all([getBoard(), needsSignIn()]);
  const roles = board.jobs.map((j) => toRole(j, portalEnabled()));

  return (
    <>
      <JsonLd data={pageGraph(def)} />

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
            <span className="font-label text-label-sm uppercase text-on-surface-variant">Referral program</span>
            <h1 id="referrals-title" className="font-headline text-display-lg-mobile lg:text-headline-lg text-on-surface">
              Refer talent. Earn ₹15,000.
            </h1>
            <p className="font-body text-body-lg text-on-surface-variant">
              Know someone great? Refer a candidate for an open MIYO Global mandate. When they are hired and onboarded, you earn a referral reward.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <a href="#referral-form" className={btnPrimary}>
                Start a referral
              </a>
              <PolicyButton className={btnSecondary}>Read full policy</PolicyButton>
            </div>
          </div>
        </div>
      </section>

      {/* Policy at a glance and how it works */}
      <section id="referral-policy" className="bg-surface-container-low py-section border-b border-outline-variant" aria-labelledby="policy-heading">
        <div className="max-w-7xl mx-auto px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <div className="lg:col-span-5 flex flex-col gap-5">
            <span className="font-label text-label-sm uppercase text-on-surface-variant">Referral Policy 2026</span>
            <h2 id="policy-heading" className="font-headline text-headline-md-mobile lg:text-headline-md text-on-surface">
              Clear terms, no small print
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">Every referral runs on the same published policy. These are the numbers that matter.</p>
            <div className="rounded-lg bg-surface border border-outline-variant overflow-hidden">
              <h3 className="px-6 py-4 bg-surface-container border-b border-outline-variant font-headline text-title-md text-on-surface">Policy at a glance</h3>
              <dl className="divide-y divide-outline-variant font-body text-body-sm">
                {POLICY.map(([k, v]) => (
                  <div key={k} className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <dt className="text-on-surface-variant">{k}</dt>
                    <dd className="font-semibold text-on-surface text-right tabular-nums">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>

          <div className="lg:col-span-7 flex flex-col gap-6">
            <h3 className="font-label text-label-sm uppercase text-on-surface-variant">How it works</h3>
            <ol className="grid grid-cols-1 sm:grid-cols-2 gap-6 items-stretch">
              {STEPS.map(([title, text], i) => (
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
              Referrals must be submitted within 30 days of the candidate coming under consideration.{" "}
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
            <span className="font-label text-label-sm uppercase text-on-surface-variant">For employers</span>
            <h2 id="hiring-cta" className="font-headline text-headline-md-mobile lg:text-headline-md text-on-surface">
              Hiring for your own team?
            </h2>
            <p className="font-body text-body-lg text-on-surface-variant">
              We build teams the same way we reward referrals: sourced, vetted, deployed, and managed, with one named delivery lead.
            </p>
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
