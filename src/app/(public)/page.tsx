import Link from 'next/link'
import { PublicHeader } from '@/components/shell/PublicShell'
import { Portrait } from '@/components/domain/Portrait'
import { LinkButton } from '@/components/ui/Button'
import { Check } from '@/components/icons'
import { selectFee } from '@/server/services/select'
import { formatMoney } from '@/lib/money'
import { SELECT_REMEDY } from '@/lib/select-terms'
import { SAMPLE_PEOPLE, noticeLabel } from '@/lib/sample-people'
import { LandingDeck } from './LandingDeck'

export const metadata = {
  title: 'Meet people ready to interview',
  description:
    'Give MIYO one role. Our recruiters screen people and introduce 3 to 5 who want the interview.',
}
export const dynamic = 'force-dynamic'

const wrap = 'mx-auto w-full max-w-content px-lg sm:px-xl'

const STEPS: [string, string, string][] = [
  [
    'You give us one role',
    'The pay range, three must-haves and when you can interview.',
    'Senior frontend engineer, Hyderabad. ₹24–32 lakh. React in production, TypeScript with tests, has fixed a slow page.',
  ],
  [
    'We call people',
    'A recruiter screens each person against your must-haves and checks pay, notice and interest.',
    'Harini walked us through the dashboard she made work with a keyboard alone.',
  ],
  [
    'You choose who to meet',
    'You see 3 to 5 people who agreed to be shown to you. Pick Interview or Pass.',
    'Interview Ananya on Tuesday. Pass on one, and tell us why.',
  ],
]

const SAMPLE_SHORTLIST: { key: string; why: string; proof: [string, string][]; ask: string }[] = [
  {
    key: 'cand-ananya',
    why: 'Leads frontend for a payments app and can show the numbers behind each release.',
    proof: [
      ['React in production', 'Six years, last three on a live checkout.'],
      ['TypeScript with tests', 'Moved two codebases over, tests in Playwright.'],
      ['Has fixed a slow page', 'Checkout went from 4.1 s to 1.6 s.'],
    ],
    ask: 'How much of the week does she want to spend leading people?',
  },
  {
    key: 'cand-harini',
    why: 'Cares about the people who use the screen, and can explain how she checks.',
    proof: [
      ['React in production', 'Four years on a dashboard product.'],
      ['TypeScript with tests', 'Writes component tests with each change.'],
      ['Has fixed a slow page', 'Cut the number of redraws on a large table.'],
    ],
    ask: 'Is moving from Bengaluru to Hyderabad workable?',
  },
  {
    key: 'cand-zoya',
    why: 'Shipped one codebase to two app stores for 300,000 people.',
    proof: [
      ['React in production', 'Five years, mostly React Native.'],
      ['TypeScript with tests', 'Typed the shared code, tests on every release.'],
      ['Has fixed a slow page', 'Reduced app start time on older phones.'],
    ],
    ask: 'How recent is her work on the web rather than mobile?',
  },
]

const FAQ: [string, string][] = [
  [
    'What do I pay, and is there anything on top?',
    'One fee per role plus tax. No unlocks, no fee when you hire. If you would rather search yourself, monthly plans are on the pricing page.',
  ],
  [
    'Do candidates know you are showing them to me?',
    'Yes. Each person agrees to be shown to your company for your role, and separately to share their contact details if you want to meet. They can withdraw at any time, and then you stop seeing them.',
  ],
  [
    'When does the clock start?',
    'When the brief is approved and the payment is confirmed, whichever is later. You see the exact due date on the order.',
  ],
  [
    'What if you find fewer than three?',
    `${SELECT_REMEDY} We do not promise that someone attends an interview or is hired.`,
  ],
]

export default async function Landing() {
  const [inr, aed] = await Promise.all([selectFee('INR'), selectFee('AED')])
  return (
    <>
      <PublicHeader />
      <main id="main">
        <section className="border-b border-outline">
          <div
            className={`${wrap} grid items-center gap-2xl py-2xl lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-4xl lg:py-3xl`}
          >
            <div>
              <h1 className="max-w-[12ch] font-headline text-display-lg-mobile text-primary sm:text-display-lg">
                Meet people ready to interview.
              </h1>
              <p className="mt-xl max-w-[46ch] text-body-lg text-on-surface">
                Give us one role. Our recruiters screen candidates, confirm interest and deliver 3–5
                introductions.
              </p>
              <p className="mt-xl text-body-md text-on-surface">
                <strong>7 days from kickoff</strong> · {formatMoney(inr, 'INR')} or {formatMoney(aed, 'AED')}{' '}
                per role, plus tax
              </p>
              <p className="text-body-sm text-text-secondary">
                Example price for this private beta. Payments are tests.
              </p>
              <div className="mt-xl flex flex-wrap items-center gap-md">
                <LinkButton href="/login?next=/r/select" size="lg">
                  Start a hiring brief
                </LinkButton>
                <LinkButton
                  href="#sample-shortlist"
                  size="lg"
                  variant="ghost"
                  className="underline underline-offset-4"
                >
                  See a sample
                </LinkButton>
              </div>
              <dl className="mt-2xl max-w-[46ch] divide-y divide-outline border-y border-outline text-body-md">
                <div className="py-md">
                  <dt className="inline text-text-secondary">Prefer to search yourself? </dt>
                  <dd className="inline">
                    <Link href="/pricing#plans" className="text-primary underline">
                      Browse pitches and request an introduction
                    </Link>
                    .
                  </dd>
                </div>
                <div className="py-md">
                  <dt className="inline text-text-secondary">Looking for work? </dt>
                  <dd className="inline">
                    <Link href="/login?next=/c/pitch" className="text-primary underline">
                      Record a 60-second pitch for free
                    </Link>
                    .
                  </dd>
                </div>
              </dl>
            </div>
            <LandingDeck />
          </div>
        </section>

        <section
          id="how-it-works"
          className="scroll-mt-[72px] border-b border-outline bg-surface-card py-3xl"
        >
          <div className={wrap}>
            <h2 className="font-headline text-headline-lg text-primary">How it works</h2>
            <ol className="mt-xl grid gap-xl lg:grid-cols-3 lg:gap-2xl">
              {STEPS.map(([title, text, example], i) => (
                <li key={title} className="border-t-[3px] border-brand-gold pt-lg">
                  <h3 className="text-title-lg text-primary">
                    {i + 1}. {title}
                  </h3>
                  <p className="mt-sm text-body-md text-on-surface">{text}</p>
                  <p className="mt-md text-body-sm text-text-secondary">For example: {example}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section id="sample-shortlist" className="scroll-mt-[72px] border-b border-outline py-3xl">
          <div className={wrap}>
            <h2 className="font-headline text-headline-lg text-primary">What you receive</h2>
            <p className="mt-sm max-w-prose text-body-md text-on-surface">
              A sample shortlist for that frontend role. These people and their answers are fictional.
            </p>
            <ul className="mt-xl divide-y divide-outline border-y border-outline">
              {SAMPLE_SHORTLIST.map((s) => {
                const p = SAMPLE_PEOPLE.find((x) => x.key === s.key)!
                return (
                  <li
                    key={s.key}
                    className="grid gap-lg py-xl lg:grid-cols-[120px_minmax(0,4fr)_minmax(0,5fr)] lg:gap-2xl"
                  >
                    <Portrait src={p.portrait} size={120} className="rounded" />
                    <div>
                      <h3 className="font-headline text-[26px] leading-[32px] text-primary">{p.name}</h3>
                      <p className="text-body-sm text-text-secondary">
                        {p.title}, {p.city}. {noticeLabel(p.noticeDays)}.
                      </p>
                      <p className="mt-md text-body-md text-on-surface">{s.why}</p>
                      <p className="mt-md text-body-sm text-text-secondary">Ask: {s.ask}</p>
                    </div>
                    <ul className="flex flex-col gap-md">
                      {s.proof.map(([k, v]) => (
                        <li key={k} className="flex gap-sm text-body-sm">
                          <Check
                            size={18}
                            strokeWidth={2}
                            className="mt-px shrink-0 text-success"
                            aria-hidden
                          />
                          <div>
                            <p className="font-semibold text-on-surface">{k}</p>
                            <p className="text-text-secondary">{v}</p>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </li>
                )
              })}
            </ul>
            <div className="mt-xl flex flex-wrap items-center gap-md">
              <LinkButton href="/login?next=/r/select" size="lg">
                Start a hiring brief
              </LinkButton>
              <LinkButton href="#main" size="lg" variant="ghost" className="underline underline-offset-4">
                Back to the top
              </LinkButton>
            </div>
          </div>
        </section>

        <section id="two-ways" className="scroll-mt-[72px] border-b border-outline bg-surface-card py-3xl">
          <div className={wrap}>
            <h2 className="font-headline text-headline-lg text-primary">
              Two ways to hire, one way to be found
            </h2>
            <div className="mt-xl grid gap-2xl lg:grid-cols-3">
              <div>
                <h3 className="text-title-lg text-primary">We find them</h3>
                <p className="mt-sm text-body-md text-on-surface">
                  MIYO Select. {formatMoney(inr, 'INR')} or {formatMoney(aed, 'AED')} per role, plus tax. 3 to
                  5 screened people in seven days.
                </p>
                <Link
                  href="/login?next=/r/select"
                  className="mt-md inline-block text-body-md text-primary underline"
                >
                  Start a hiring brief
                </Link>
              </div>
              <div>
                <h3 className="text-title-lg text-primary">You find them</h3>
                <p className="mt-sm text-body-md text-on-surface">
                  Watch pitches and shortlist for free. Asking someone for an introduction uses one unlock.
                  You get five a month at no cost.
                </p>
                <Link
                  href="/pricing#plans"
                  className="mt-md inline-block text-body-md text-primary underline"
                >
                  Compare plans
                </Link>
              </div>
              <div id="for-candidates" className="scroll-mt-[96px]">
                <h3 className="text-title-lg text-primary">You want to be found</h3>
                <p className="mt-sm text-body-md text-on-surface">
                  Record three short answers. Companies see your pitch before your surname, and your contact
                  details only when you agree. Free, always.
                </p>
                <Link
                  href="/login?next=/c/pitch"
                  className="mt-md inline-block text-body-md text-primary underline"
                >
                  Record a pitch
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section id="questions" className="scroll-mt-[72px] py-3xl">
          <div className={`${wrap} grid gap-xl lg:grid-cols-[1fr_2fr]`}>
            <h2 className="font-headline text-headline-lg text-primary">Questions people ask first</h2>
            <div className="divide-y divide-outline border-y border-outline">
              {FAQ.map(([q, a]) => (
                <details key={q} className="py-md">
                  <summary className="flex min-h-[44px] cursor-pointer items-center text-title-md text-primary">
                    {q}
                  </summary>
                  <p className="max-w-prose pb-md text-body-md text-on-surface">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
