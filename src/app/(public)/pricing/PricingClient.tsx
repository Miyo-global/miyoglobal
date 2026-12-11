'use client'

import { useState } from 'react'
import { Check, ChevronDown, Info, X } from '@/components/icons'
import { LinkButton } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'

type P = {
  code: string
  name: string
  inr: number
  aed: number
  unlocks: number
  roles: number
  seats: number
  features: Record<string, boolean>
}

const FAQ = [
  [
    'What counts as an unlock?',
    'Sending one match request to one candidate. Watching pitches, passing and shortlisting are free and unlimited.',
  ],
  [
    'What if the candidate does not answer?',
    'If they do not reply within 48 hours, the request expires and the unlock comes back to you. A decline does not refund the unlock.',
  ],
  [
    'Can I change plans?',
    'Upgrades start the same day and you pay for the days left in the month. Moving to a lower plan takes effect on the 1st of next month.',
  ],
  [
    'Do I get GST or VAT invoices?',
    'Yes. Indian companies get a GST invoice in INR, UAE companies get a VAT invoice in AED. Every payment creates one in Billing.',
  ],
  [
    'How can I pay?',
    'Card or UPI in INR, card in AED, or bank transfer in either currency. This beta uses a test checkout and takes no real money.',
  ],
  [
    'What happens if I let a match expire?',
    'After a candidate accepts, you have 48 hours to send the first message. If you miss it, the match expires and your public Reliability score drops.',
  ],
]

export function PricingClient({
  plans,
  extraInr,
  extraAed,
}: {
  plans: P[]
  extraInr: number
  extraAed: number
}) {
  const [cur, setCur] = useState<'INR' | 'AED'>('INR')
  const price = (p: P) =>
    p.code === 'ENTERPRISE'
      ? 'Custom'
      : p.code === 'FREE'
        ? cur === 'INR'
          ? '₹0'
          : 'AED 0'
        : formatMoney(cur === 'INR' ? p.inr : p.aed, cur)
  const tax = cur === 'INR' ? '18% GST' : '5% VAT'
  const rows: [string, (p: P) => React.ReactNode][] = [
    ['Match requests a month', (p) => (p.unlocks === -1 ? 'Custom' : p.unlocks)],
    ['Open roles', (p) => (p.roles === -1 ? 'Unlimited' : p.roles)],
    ['Seats', (p) => (p.seats === -1 ? 'Unlimited' : p.seats)],
    ['Deck, fit score, 48-hour timer', () => true],
    ['Async video questions', (p) => !!p.features.asyncQuestions],
    ['Share links for hiring managers', (p) => !!p.features.shareLinks],
    ['Analytics', (p) => !!p.features.analytics],
    ['MIYO ATS sync, roles and permissions', (p) => !!p.features.atsSync],
    ['Single sign-on', (p) => !!p.features.sso],
  ]
  const wrap = 'mx-auto max-w-[1280px] px-lg sm:px-xl'
  const badge: Record<string, string> = {
    FREE: 'Starter',
    GROWTH: 'Most common',
    TEAM: 'Multi-seat',
    ENTERPRISE: 'Custom',
  }
  const blurb: Record<string, string> = {
    FREE: 'Try the video-first deck and send your first match requests.',
    GROWTH: 'For active hiring teams that need async video questions and shareable blind links.',
    TEAM: 'For multi-recruiter teams syncing hires into an ATS.',
    ENTERPRISE: 'Custom pricing, roles, seats and unlock allowance for your hiring volume.',
  }
  const perks = (p: P) =>
    [
      p.unlocks === -1 ? 'Custom unlock allowance' : `${p.unlocks} monthly unlocks`,
      p.roles === -1 ? 'Unlimited open roles' : `${p.roles} open ${p.roles === 1 ? 'role' : 'roles'}`,
      p.seats === -1 ? 'Unlimited seats' : `${p.seats} ${p.seats === 1 ? 'seat' : 'seats'}`,
      'Free pass and shortlist',
      p.features.asyncQuestions && 'Async video questions',
      p.features.shareLinks && 'Share links',
      p.features.analytics && 'Analytics',
      p.features.atsSync && 'ATS sync and permissions',
      p.features.sso && 'Single sign-on',
    ].filter(Boolean) as string[]
  return (
    <div>
      <section className="border-b border-outline py-3xl">
        <div className={cn(wrap, 'flex flex-col justify-between gap-xl md:flex-row md:items-end')}>
          <div className="flex max-w-2xl flex-col gap-md">
            <span className="font-mono text-mono-sm uppercase tracking-wider text-on-gold-container">
              Transparent pricing · India &amp; UAE
            </span>
            <h1 className="font-headline text-display-md text-primary sm:text-display-lg">
              Pay only when you request a match.
            </h1>
            <p className="text-body-md text-text-secondary">
              Candidates always use MIYO for free. For employers, passing and shortlisting are free; one
              unlock equals one match request.
            </p>
          </div>
          <div className="rounded-md border border-outline bg-surface-card p-md">
            <p className="mb-sm text-label-sm text-text-secondary">Display currency &amp; tax region</p>
            <div
              role="radiogroup"
              aria-label="Currency"
              className="inline-flex gap-xs rounded bg-surface-container p-xs"
            >
              {(
                [
                  ['INR', 'INR (₹) · India'],
                  ['AED', 'AED · UAE'],
                ] as const
              ).map(([c, label]) => (
                <button
                  key={c}
                  role="radio"
                  aria-checked={cur === c}
                  onClick={() => setCur(c)}
                  className={cn(
                    'min-h-[40px] rounded px-md font-mono text-mono-sm',
                    cur === c ? 'bg-primary text-on-primary' : 'text-on-surface',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-outline bg-surface-card py-3xl">
        <div className={cn(wrap, 'flex flex-col gap-xl')}>
          <ul className="grid gap-lg md:grid-cols-2 xl:grid-cols-4">
            {plans.map((p) => {
              const ent = p.code === 'ENTERPRISE'
              return (
                <li
                  key={p.code}
                  className={cn(
                    'flex flex-col gap-md rounded-md p-xl',
                    ent
                      ? 'bg-primary text-on-primary'
                      : p.code === 'GROWTH'
                        ? 'border-2 border-primary bg-surface-card'
                        : 'border border-outline bg-surface',
                  )}
                  data-testid={`plan-${p.code}`}
                >
                  <div className="flex items-center justify-between gap-sm">
                    <h2
                      className={cn(
                        'font-title text-title-lg font-semibold',
                        ent ? 'text-on-primary' : 'text-primary',
                      )}
                    >
                      {p.name}
                    </h2>
                    <span
                      className={cn(
                        'rounded-sm px-sm py-[2px] text-label-sm',
                        ent
                          ? 'bg-brand-gold text-on-brand-gold'
                          : p.code === 'GROWTH'
                            ? 'bg-gold-container text-on-gold-container'
                            : p.code === 'TEAM'
                              ? 'bg-info-container text-on-info-container'
                              : 'bg-surface-container text-text-secondary',
                      )}
                    >
                      {badge[p.code]}
                    </span>
                  </div>
                  <div>
                    <p className="flex items-baseline gap-xs">
                      <span
                        className={cn(
                          'font-mono text-[32px] font-semibold leading-tight',
                          ent ? 'text-on-primary' : 'text-primary',
                        )}
                        data-testid={`price-${p.code}`}
                      >
                        {price(p)}
                      </span>
                      {!ent && <span className="text-body-sm opacity-70">/ month</span>}
                    </p>
                    <p className="font-mono text-mono-sm opacity-70">
                      {ent ? 'Priced with you' : p.code === 'FREE' ? 'No card needed' : `+ ${tax}`}
                    </p>
                  </div>
                  <p className={cn('text-body-sm', ent ? 'text-outline-strong' : 'text-text-secondary')}>
                    {blurb[p.code]}
                  </p>
                  <ul
                    className={cn(
                      'flex flex-1 flex-col gap-sm border-t pt-md text-body-sm',
                      ent ? 'border-secondary-navy' : 'border-outline',
                    )}
                  >
                    {perks(p).map((x) => (
                      <li key={x} className="flex items-center gap-sm">
                        <Check
                          size={16}
                          strokeWidth={1.75}
                          className={ent ? 'text-brand-gold' : 'text-success'}
                          aria-hidden
                        />
                        {x}
                      </li>
                    ))}
                  </ul>
                  {ent ? (
                    <a
                      href="mailto:beta@miyoglobal.com"
                      className="inline-flex min-h-[44px] w-full items-center justify-center rounded bg-brand-gold text-label-lg font-semibold text-on-brand-gold hover:opacity-90"
                    >
                      Talk to us
                    </a>
                  ) : (
                    <LinkButton href="/login" variant={p.code === 'GROWTH' ? 'primary' : 'secondary'} full>
                      {p.code === 'FREE' ? 'Start free' : `Choose ${p.name}`}
                    </LinkButton>
                  )}
                </li>
              )
            })}
          </ul>
          <div className="grid gap-lg md:grid-cols-[3fr_2fr]">
            <div className="flex items-center justify-between gap-lg rounded-md border border-outline bg-surface p-lg">
              <div>
                <p className="text-label-md font-semibold text-on-gold-container">Additional unlock rate</p>
                <p className="mt-xs text-body-md text-on-surface">
                  Need more match requests mid-month? Buy extra unlocks at any time. Purchased unlocks
                  don&apos;t expire.
                </p>
              </div>
              <p className="shrink-0 text-right">
                <span className="block font-mono text-mono-lg text-primary">
                  {cur === 'INR' ? formatMoney(extraInr, 'INR') : formatMoney(extraAed, 'AED')}
                </span>
                <span className="text-body-sm text-text-secondary">per unlock + {tax}</span>
              </p>
            </div>
            <div className="flex gap-md rounded-md border border-brand-gold bg-gold-container p-lg text-on-gold-container">
              <Info size={18} strokeWidth={1.75} className="mt-[2px] shrink-0" aria-hidden />
              <div>
                <p className="text-label-md font-semibold">Regional pricing &amp; tax note</p>
                <p className="mt-xs text-body-sm">
                  India plans are billed in INR + 18% GST. UAE plans are billed in AED + 5% VAT. Candidates
                  are always free.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-b border-outline py-3xl">
        <div className={wrap}>
          <h2 className="mb-lg font-headline text-headline-lg text-primary">Plan comparison</h2>
          <div
            tabIndex={0}
            role="region"
            aria-label="Plan comparison"
            className="relative overflow-x-auto rounded-md border border-outline bg-surface-card"
          >
            <table className="w-full text-left text-body-sm">
              <thead className="bg-surface-container">
                <tr className="border-b border-outline">
                  <th className="px-md py-md font-medium text-text-secondary">Feature</th>
                  {plans.map((p) => (
                    <th key={p.code} className="px-md py-md font-semibold text-on-surface">
                      {p.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, get]) => (
                  <tr key={label} className="border-b border-outline last:border-0">
                    <td className="px-md py-md font-semibold text-on-surface">{label}</td>
                    {plans.map((p) => {
                      const v = get(p)
                      return (
                        <td key={p.code} className="px-md py-md font-mono">
                          {v === true ? (
                            <Check
                              size={18}
                              strokeWidth={1.75}
                              className="text-success"
                              aria-label="Included"
                            />
                          ) : v === false ? (
                            <X
                              size={18}
                              strokeWidth={1.75}
                              className="text-text-secondary"
                              aria-label="Not included"
                            />
                          ) : (
                            v
                          )}
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="py-3xl">
        <div className={cn(wrap, 'grid gap-2xl lg:grid-cols-[2fr_3fr]')}>
          <div>
            <h2 className="mb-lg font-headline text-headline-lg text-primary">How plan changes work</h2>
            <div className="flex flex-col divide-y divide-outline rounded-md border border-outline bg-surface-card p-xl">
              {(
                [
                  ['Upgrades', 'Upgrades start the same day and you pay for the days left in the month.'],
                  ['Downgrades', 'Moving to a lower plan takes effect on the 1st of next month.'],
                ] as const
              ).map(([q, a]) => (
                <div key={q} className="py-md first:pt-0 last:pb-0">
                  <h3 className="font-title text-title-md font-semibold text-primary">{q}</h3>
                  <p className="mt-xs text-body-sm text-text-secondary">{a}</p>
                </div>
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-lg font-headline text-headline-lg text-primary">Billing FAQs</h2>
            <div className="flex flex-col divide-y divide-outline rounded-md border border-outline bg-surface-card px-xl">
              {FAQ.filter((_, i) => i !== 2).map(([q, a], i) => (
                <details key={q} className="group py-lg" open={i === 0}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-md text-label-lg font-semibold text-primary">
                    {q}
                    <ChevronDown
                      size={18}
                      strokeWidth={1.75}
                      className="shrink-0 transition-transform group-open:rotate-180"
                      aria-hidden
                    />
                  </summary>
                  <p className="mt-sm text-body-sm text-text-secondary">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
