import { PublicHeader } from '@/components/shell/PublicShell'
import { LinkButton } from '@/components/ui/Button'

export const metadata = { title: 'Hiring in India and the UAE' }

const STEPS_C = [
  [
    'Record a 60-second pitch',
    'Three prompts, 20 seconds each: a recent win, your stack, when you can start. The MIYO desk reviews every pitch within one working day.',
  ],
  [
    'Stay anonymous until you say yes',
    'Companies see "Ananya R.", your pitch and your verified skills. Your name, phone and employers stay private until you accept a match.',
  ],
  [
    'Answer within 48 hours',
    'A request names the company, the role and the exact pay range. Accept and the chat opens; the company then has 48 hours to reply.',
  ],
]
const STEPS_R = [
  [
    'Verify in about 5 minutes',
    'We check your GSTIN, CIN, DPIIT, Udyam, UAE trade licence or D-U-N-S against registries and show candidates a trust badge.',
  ],
  [
    'Swipe a ranked deck',
    'Each role gets its own deck of blind pitches ranked by fit, with the pay band and the three reasons for the score. Swiping is free.',
  ],
  [
    'Pay per match request',
    'A request costs one unlock. The Free Trial includes 5 a month. If a candidate does not answer in 48 hours, the unlock comes back.',
  ],
]

export default function Landing() {
  return (
    <>
      <PublicHeader />
      <main id="main">
        <section className="mx-auto max-w-content px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
          <p className="text-label-sm tracking-wider uppercase text-text-secondary">
            MIYO beta · India and the UAE
          </p>
          <h1 className="mt-3 max-w-3xl font-headline text-display-lg-mobile text-primary sm:text-display-lg">
            Hire from a 60-second pitch, not a CV.
          </h1>
          <p className="mt-5 max-w-prose text-body-lg text-on-surface">
            Candidates record a short video and prove skills with timed exams. Companies swipe a blind, ranked
            deck and pay only to request a match. The MIYO staffing desk reviews every pitch and every
            company.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <LinkButton href="/login" variant="accent" size="lg">
              Try the demo
            </LinkButton>
            <LinkButton href="/pricing" variant="secondary" size="lg">
              See pricing
            </LinkButton>
          </div>
        </section>
        <section className="border-y border-outline bg-surface-card">
          <div className="mx-auto grid max-w-content gap-10 px-4 py-16 sm:px-6 lg:grid-cols-2">
            <div>
              <h2 className="font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
                For candidates
              </h2>
              <p className="mt-1 text-body-md text-text-secondary">Always free.</p>
              <ol className="mt-6 space-y-6">
                {STEPS_C.map(([t, d], i) => (
                  <li key={t} className="flex gap-4">
                    <span className="font-mono text-title-md text-primary">{i + 1}</span>
                    <div>
                      <h3 className="text-title-md text-on-surface">{t}</h3>
                      <p className="mt-1 max-w-prose text-body-md text-on-surface">{d}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <h2 className="font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
                For companies
              </h2>
              <p className="mt-1 text-body-md text-text-secondary">
                ₹12,500 / month + 18% GST on Growth. Free Trial for 5 requests a month.
              </p>
              <ol className="mt-6 space-y-6">
                {STEPS_R.map(([t, d], i) => (
                  <li key={t} className="flex gap-4">
                    <span className="font-mono text-title-md text-primary">{i + 1}</span>
                    <div>
                      <h3 className="text-title-md text-on-surface">{t}</h3>
                      <p className="mt-1 max-w-prose text-body-md text-on-surface">{d}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>
        <section className="mx-auto max-w-content px-4 py-16 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-[1fr_1fr]">
            <div>
              <p className="text-label-sm tracking-wider uppercase text-text-secondary">MIYO Select</p>
              <h2 className="mt-2 font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
                Or let our desk build the shortlist.
              </h2>
              <p className="mt-3 max-w-prose text-body-md text-on-surface">
                For ₹25,000 + GST per role, MIYO recruiters search, call and screen candidates, then deliver 3
                to 5 people who have confirmed interest, with notes on why we picked each one. Shortlist in 7
                days, or your fee back.
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-4 self-end">
              {[
                ['48 h', 'to accept a request, and for the company to reply'],
                ['5', 'free match requests a month on the Free Trial'],
                ['70', 'exam score for a verified skill badge'],
                ['7 days', 'for a MIYO Select shortlist'],
              ].map(([n, l]) => (
                <div key={l} className="rounded-md border border-outline bg-surface-card p-4">
                  <dt className="font-mono text-headline-md text-on-surface">{n}</dt>
                  <dd className="mt-1 text-body-sm text-on-surface">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      </main>
    </>
  )
}
