import Link from 'next/link'
import { PublicHeader } from '@/components/shell/PublicShell'
import { Portrait } from '@/components/domain/Portrait'
import { LinkButton } from '@/components/ui/Button'
import {
  ArrowRight,
  CalendarCheck,
  Check,
  ChevronRight,
  ClipboardList,
  MessagesSquare,
  Play,
  type LucideIcon,
} from '@/components/icons'
import { selectFee } from '@/server/services/select'
import { formatMoney } from '@/lib/money'
import { cn } from '@/lib/cn'
import { SELECT_REMEDY, SELECT_START } from '@/lib/select-terms'
import { SAMPLE_PEOPLE, noticeLabel, type SamplePitch } from '@/lib/sample-people'
import { LandingDeck } from './LandingDeck'

export const metadata = {
  title: 'A shortlist worth meeting',
  description:
    'Tell us who you need. In seven days, MIYO recruiters introduce you to 3–5 screened candidates who want to interview.',
}
export const dynamic = 'force-dynamic'

const wrap = 'mx-auto w-full max-w-content px-lg sm:px-2xl'
const person = (key: string) => SAMPLE_PEOPLE.find((x) => x.key === key)!

const STEPS: [LucideIcon, string, string][] = [
  [
    ClipboardList,
    'Share your brief',
    'One role: the pay range, three must-haves and when you can interview.',
  ],
  [
    MessagesSquare,
    'We screen each person',
    'A recruiter checks each person against your must-haves, and confirms pay, notice and interest.',
  ],
  [
    CalendarCheck,
    'Choose whom to meet',
    'You see 3 to 5 people who agreed to be shown to you. Pick Interview or Pass for each.',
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
    'How is the fee paid?',
    'In the pilot, MIYO sends an invoice and you pay it by bank transfer. The MIYO desk records the payment; the app never charges a card. The sample accounts use a test checkout and nothing is charged.',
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

/** A portrait tile in the hero. It opens the interactive sample deck below, where every pitch can be reviewed. */
function Tile({ p, big }: { p: SamplePitch; big?: boolean }) {
  return (
    <Link
      href="#sample-pitches"
      aria-label={`See sample pitches, starting with ${p.name}, ${p.title}`}
      className={cn(
        'group relative isolate block overflow-hidden rounded-2xl bg-primary text-on-primary',
        big ? 'aspect-[0.76] sm:aspect-[0.76]' : 'aspect-[1/1.08]',
      )}
    >
      <Portrait
        src={p.portrait}
        size={560}
        sizes={big ? '(min-width: 1024px) 340px, 58vw' : '(min-width: 1024px) 220px, 38vw'}
        priority
        className="absolute inset-0 -z-10 size-full object-[50%_22%] transition-transform duration-slow ease-standard group-hover:scale-[1.03]"
      />
      <span
        aria-hidden
        className={cn(
          'absolute grid place-items-center rounded-full bg-surface-card text-primary shadow-2',
          big ? 'right-lg top-lg size-11' : 'right-md top-md size-9 sm:size-10',
        )}
      >
        <Play size={16} className="ml-px fill-current" />
      </span>
      <span
        className={cn(
          'absolute inset-x-0 bottom-0 flex flex-col bg-deep-navy/55',
          big ? 'px-lg py-md sm:px-xl sm:py-lg' : 'px-md py-sm',
        )}
      >
        <span
          className={cn(
            'font-heading font-bold tracking-[-0.025em]',
            big ? 'text-[1.25rem] sm:text-[1.75rem] sm:leading-tight' : 'text-[0.875rem] sm:text-[1.25rem]',
          )}
        >
          {p.name}
        </span>
        <span
          className={cn(
            'text-navy-100',
            big ? 'text-label-sm sm:text-body-md' : 'hidden text-label-sm sm:block',
          )}
        >
          {p.title}
        </span>
      </span>
    </Link>
  )
}

export default async function Landing() {
  const [inr, aed] = await Promise.all([selectFee('INR'), selectFee('AED')])
  const fee = `${formatMoney(inr, 'INR')} or ${formatMoney(aed, 'AED')}`
  return (
    <>
      <PublicHeader />
      <main id="main">
        <section aria-labelledby="hero-title">
          <div
            className={`${wrap} grid items-center gap-2xl py-2xl sm:py-3xl lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-[4%] lg:py-[clamp(54px,6vw,96px)]`}
          >
            <div>
              <p className="flex items-center gap-sm text-label-md text-on-surface">
                <span className="size-2.5 rounded-full bg-brand-gold" aria-hidden />
                MIYO Select <span aria-hidden>·</span> India and the UAE
              </p>
              <h1 id="hero-title" className="mt-lg font-heading text-display text-primary sm:mt-xl">
                A shortlist <br className="hidden sm:inline" />
                worth <span className="mark">meeting.</span>
              </h1>
              <p className="mt-lg max-w-[30rem] text-body-lg text-text-secondary sm:mt-xl">
                Tell us who you need. In seven days, our recruiters introduce you to{' '}
                <span className="whitespace-nowrap">3–5</span> screened candidates who want to interview.
              </p>
              <div className="mt-xl flex flex-wrap items-center gap-x-xl gap-y-md sm:mt-2xl">
                <LinkButton href="/login?next=/r/select" size="lg" variant="accent">
                  Start a hiring brief
                  <ArrowRight aria-hidden />
                </LinkButton>
                <Link
                  href="#sample-shortlist"
                  className="inline-flex min-h-[44px] items-center gap-xs rounded-md text-label-lg text-primary hover:text-navy-600"
                >
                  See a shortlist
                  <ChevronRight size={18} aria-hidden />
                </Link>
              </div>
              <p className="mt-lg text-label-sm text-text-secondary">
                <span className="tabular">{fee}</span> per role + tax · Pilot pricing
              </p>
            </div>
            <div className="w-full max-w-[600px] lg:max-w-none">
              <div className="grid grid-cols-[1.5fr_1fr] items-center gap-sm sm:gap-md">
                <Tile p={person('cand-ananya')} big />
                <div className="grid gap-sm sm:gap-md">
                  <Tile p={person('cand-mohammed')} />
                  <Tile p={person('cand-deepika')} />
                </div>
              </div>
              <p className="mt-md text-right text-label-sm text-text-secondary">
                Play a sample pitch · Fictional candidates
              </p>
            </div>
          </div>
        </section>

        <section
          id="how-it-works"
          aria-labelledby="how-title"
          className="scroll-mt-[84px] bg-surface py-2xl sm:py-3xl"
        >
          <div className={wrap}>
            <h2 id="how-title" className="sr-only">
              How it works
            </h2>
            <ol className="grid gap-xl md:grid-cols-3 md:gap-[4%]">
              {STEPS.map(([Icon, title, text]) => (
                <li key={title} className="flex items-start gap-lg">
                  <span className="grid size-11 shrink-0 place-items-center rounded-[14px] border border-outline bg-surface-card text-primary">
                    <Icon size={22} strokeWidth={1.8} aria-hidden />
                  </span>
                  <div>
                    <h3 className="text-h3 text-primary">{title}</h3>
                    <p className="mt-xs text-body-sm text-text-secondary">{text}</p>
                  </div>
                </li>
              ))}
            </ol>
            <p className="mt-xl border-t border-outline pt-lg text-body-sm text-text-secondary">
              {SELECT_START}
            </p>
          </div>
        </section>

        <section
          id="sample-shortlist"
          aria-labelledby="shortlist-title"
          className="scroll-mt-[84px] py-3xl sm:py-[72px]"
        >
          <div className={wrap}>
            <div className="flex flex-wrap items-end justify-between gap-lg">
              <div className="max-w-[40rem]">
                <p className="flex items-center gap-sm text-label-md text-text-secondary">
                  <span className="size-2 rounded-full bg-brand-gold" aria-hidden />
                  Example shortlist
                </p>
                <h2 id="shortlist-title" className="mt-sm font-heading text-h1 text-primary">
                  What you receive
                </h2>
                <p className="mt-sm text-body-md text-text-secondary">
                  A sample shortlist for a senior frontend role in Hyderabad, ₹24–32 lakh. Each person is
                  checked against the three must-haves. These people and their answers are fictional.
                </p>
              </div>
              <LinkButton href="/login?next=/r/select" size="lg">
                Start a hiring brief
              </LinkButton>
            </div>
            <ul className="mt-xl divide-y divide-outline rounded-xl border border-outline bg-surface-card">
              {SAMPLE_SHORTLIST.map((s) => {
                const p = person(s.key)
                return (
                  <li
                    key={s.key}
                    className="grid gap-lg p-5 sm:p-[26px] lg:grid-cols-[minmax(0,5fr)_minmax(0,4fr)] lg:gap-2xl"
                  >
                    <div className="flex gap-lg">
                      <Portrait src={p.portrait} size={88} className="size-16 rounded-lg sm:size-[88px]" />
                      <div className="min-w-0">
                        <h3 className="font-heading text-title-lg text-primary">{p.name}</h3>
                        <p className="text-body-sm text-text-secondary">
                          {p.title}, {p.city} · {noticeLabel(p.noticeDays)}
                        </p>
                        <p className="mt-md text-body-md text-on-surface">{s.why}</p>
                        <p className="mt-sm text-body-sm text-text-secondary">
                          <span className="font-semibold text-on-surface">Ask in the interview:</span> {s.ask}
                        </p>
                      </div>
                    </div>
                    <ul
                      className="flex flex-col gap-md lg:border-l lg:border-outline lg:pl-2xl"
                      aria-label="Must-haves"
                    >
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
          </div>
        </section>

        <section
          id="sample-pitches"
          aria-labelledby="deck-title"
          className="scroll-mt-[84px] bg-surface py-3xl sm:py-[72px]"
        >
          <div
            className={`${wrap} grid items-start gap-2xl lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-4xl`}
          >
            <div className="max-w-[34rem] lg:sticky lg:top-[120px]">
              <h2 id="deck-title" className="font-heading text-h1 text-primary">
                Review pitches the way you would
              </h2>
              <p className="mt-md text-body-md text-text-secondary">
                Seventeen sample people, one at a time. Shortlist or pass with the buttons, a swipe or the
                arrow keys, and undo any decision. With MIYO Select our recruiters do this part for you, then
                call each person before you see them.
              </p>
              <ul className="mt-xl flex flex-col gap-md text-body-sm text-on-surface">
                {[
                  'Watching and shortlisting are always free.',
                  'Surnames and contact details stay hidden until the person agrees.',
                  'Nothing you do here is saved or sent.',
                ].map((t) => (
                  <li key={t} className="flex gap-sm">
                    <Check size={18} strokeWidth={2} className="mt-px shrink-0 text-success" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <LandingDeck />
          </div>
        </section>

        <section aria-labelledby="paths-title" className="py-3xl sm:py-[72px]">
          <div className={wrap}>
            <h2 id="paths-title" className="font-heading text-h1 text-primary">
              Other ways to use MIYO
            </h2>
            <div className="mt-xl grid gap-lg md:grid-cols-2">
              <div className="flex flex-col rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">
                <h3 className="font-heading text-title-lg text-primary">Prefer to search yourself?</h3>
                <p className="mt-sm flex-1 text-body-md text-text-secondary">
                  Watch pitches and shortlist for free. Asking someone for an introduction uses one unlock,
                  and you get five a month at no cost. Monthly plans add more.
                </p>
                <div className="mt-xl">
                  <LinkButton href="/pricing#plans" variant="secondary">
                    Compare plans
                    <ArrowRight aria-hidden />
                  </LinkButton>
                </div>
              </div>
              <div
                id="for-candidates"
                className="on-navy flex scroll-mt-[96px] flex-col rounded-xl bg-primary p-5 text-on-primary sm:p-[26px]"
              >
                <h3 className="font-heading text-title-lg text-on-primary">Looking for work?</h3>
                <p className="mt-sm flex-1 text-body-md text-navy-100">
                  Record three short answers. Companies see your pitch before your surname, and your contact
                  details only when you agree. Free, always.
                </p>
                <div className="mt-xl">
                  <LinkButton href="/login?next=/c/pitch" variant="accent">
                    Record a 60-second pitch for free
                  </LinkButton>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="questions"
          aria-labelledby="faq-title"
          className="scroll-mt-[84px] border-t border-outline py-3xl sm:py-[72px]"
        >
          <div className={`${wrap} grid gap-xl lg:grid-cols-[1fr_2fr]`}>
            <div>
              <h2 id="faq-title" className="font-heading text-h1 text-primary">
                Questions people ask first
              </h2>
              <p className="mt-sm text-body-md text-text-secondary">
                Fee: <span className="tabular">{fee}</span> per role, plus tax.
              </p>
            </div>
            <div className="divide-y divide-outline border-y border-outline">
              {FAQ.map(([q, a]) => (
                <details key={q} className="group py-sm">
                  <summary className="flex min-h-[52px] cursor-pointer list-none items-center justify-between gap-lg text-title-md text-primary [&::-webkit-details-marker]:hidden">
                    {q}
                    <ChevronRight
                      size={20}
                      className="shrink-0 text-text-secondary transition-transform duration-fast group-open:rotate-90"
                      aria-hidden
                    />
                  </summary>
                  <p className="max-w-prose pb-md text-body-md text-text-secondary">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </main>
    </>
  )
}
