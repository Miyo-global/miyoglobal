'use client'

import { useState } from 'react'
import { ArrowRight, Check, ChevronRight, X } from '@/components/icons'
import { StatusChip } from '@/components/ui/Chips'
import { LinkButton } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import { formatMoney } from '@/lib/money'
import { SELECT_REMEDY, SELECT_START } from '@/lib/select-terms'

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

const FAQ: [string, string][] = [
  [
    'What uses an unlock?',
    'Sending one request for an introduction to one person. Watching pitches, passing, shortlisting and undo are free. MIYO Select never uses unlocks.',
  ],
  [
    'What if the person does not answer?',
    'After 48 hours the request ends and the unlock comes back. If they say no, the unlock is spent.',
  ],
  [
    'Can I change plans?',
    'Upgrades start the same day and you pay for the days left in the month. A lower plan starts on the 1st of next month.',
  ],
  [
    'Is this real money?',
    'Not in the sample accounts: their checkout and invoices are tests and no card is charged. Monthly plans run only there during the beta. In the pilot, MIYO Select is invoiced and paid by bank transfer, and the MIYO desk records the payment. The app never charges a card.',
  ],
]

const wrap = 'mx-auto w-full max-w-content px-lg sm:px-2xl'

export function PricingClient({
  plans,
  extra,
  select,
}: {
  plans: P[]
  extra: { INR: number; AED: number }
  select: { INR: number; AED: number }
}) {
  const [cur, setCur] = useState<'INR' | 'AED'>('INR')
  const tax = cur === 'INR' ? '18% GST' : '5% VAT'
  const price = (p: P) =>
    p.code === 'ENTERPRISE'
      ? 'By agreement'
      : p.inr === 0 && p.aed === 0
        ? cur === 'INR'
          ? '₹0'
          : 'AED 0'
        : formatMoney(cur === 'INR' ? p.inr : p.aed, cur)
  const rows: [string, (p: P) => React.ReactNode][] = [
    ['Introduction requests a month', (p) => (p.unlocks === -1 ? 'By agreement' : p.unlocks)],
    ['Open roles', (p) => (p.roles === -1 ? 'No limit' : p.roles)],
    ['Seats', (p) => (p.seats === -1 ? 'No limit' : p.seats)],
    ['Watch, pass, shortlist', () => true],
    ['Extra video questions', (p) => !!p.features.asyncQuestions],
    ['Share links for hiring managers', (p) => !!p.features.shareLinks],
    ['Analytics', (p) => !!p.features.analytics],
    ['Hires sent to your ATS (simulated)', (p) => !!p.features.atsSync],
  ]
  const SELECT_GETS = [
    '3 to 5 people, each checked against your three must-haves',
    'A recruiter call with each person about pay, notice and interest',
    'Each person agreed to be shown to you; contact details follow their second yes',
    'You choose Interview or Pass for each person',
  ]
  return (
    <>
      <section className="py-2xl lg:py-3xl">
        <div className={cn(wrap, 'flex flex-col justify-between gap-xl md:flex-row md:items-end')}>
          <div className="max-w-[40rem]">
            <p className="flex items-center gap-sm text-label-md text-text-secondary">
              <span className="size-2 rounded-full bg-brand-gold" aria-hidden />
              Pricing
            </p>
            <h1 className="mt-sm font-heading text-display-md text-primary">
              Pay for a shortlist, or search yourself.
            </h1>
            <p className="mt-md text-body-lg text-text-secondary">
              Candidates never pay. The sample accounts use a test checkout; pilot companies pay MIYO Select
              by invoice and bank transfer.
            </p>
          </div>
          <div
            role="radiogroup"
            aria-label="Currency"
            className="inline-flex shrink-0 self-start rounded-md bg-surface-container p-xs md:self-auto"
          >
            {(
              [
                ['INR', 'INR, India'],
                ['AED', 'AED, UAE'],
              ] as const
            ).map(([c, label]) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={cur === c}
                onClick={() => setCur(c)}
                className={cn(
                  'min-h-[44px] rounded-[10px] px-lg text-label-md transition-colors duration-fast',
                  cur === c
                    ? 'bg-surface-card text-primary shadow-1'
                    : 'text-text-secondary hover:text-primary',
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section id="select" aria-labelledby="select-title" className="pb-3xl">
        <div className={wrap}>
          <div className="grid overflow-hidden rounded-xl border border-outline bg-surface-card lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <div className="p-5 sm:p-[26px] lg:p-2xl">
              <div className="flex flex-wrap items-center gap-sm">
                <h2 id="select-title" className="font-heading text-h2 text-primary">
                  MIYO Select
                </h2>
                <StatusChip tone="gold">We find them</StatusChip>
              </div>
              <p className="mt-sm text-body-md text-text-secondary">
                Our recruiters find, call and screen people for one role, then introduce 3 to 5 who want the
                interview.
              </p>
              <p className="mt-xl flex flex-wrap items-baseline gap-x-sm">
                <span
                  data-testid="price-SELECT"
                  className="tabular text-[2.75rem] font-extrabold leading-none tracking-[-0.04em] text-primary"
                >
                  {formatMoney(select[cur], cur)}
                </span>
                <span className="text-body-md text-text-secondary">per role + {tax}</span>
              </p>
              <ul className="mt-xl flex flex-col gap-md text-body-md text-on-surface">
                {SELECT_GETS.map((t) => (
                  <li key={t} className="flex gap-sm">
                    <Check size={18} strokeWidth={2} className="mt-[3px] shrink-0 text-success" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
              <div className="mt-xl">
                <LinkButton href="/login?next=/r/select" size="lg" variant="accent">
                  Start a hiring brief
                  <ArrowRight aria-hidden />
                </LinkButton>
              </div>
            </div>
            <dl className="divide-y divide-outline border-t border-outline bg-surface px-5 sm:px-[26px] lg:border-l lg:border-t-0 lg:px-2xl lg:py-lg">
              {(
                [
                  ['When', `Within seven days. ${SELECT_START}`],
                  ['If we fall short', SELECT_REMEDY],
                  ['On top', 'Tax only. No unlocks and no fee when you hire.'],
                  [
                    'How you pay',
                    'In the pilot, an invoice paid by bank transfer, recorded by the MIYO desk. Sample accounts use a test checkout.',
                  ],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="py-lg">
                  <dt className="text-label-md text-primary">{k}</dt>
                  <dd className="mt-xs text-body-sm text-text-secondary">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section
        id="plans"
        aria-labelledby="plans-title"
        className="scroll-mt-[84px] border-t border-outline bg-surface py-3xl"
      >
        <div className={wrap}>
          <div className="flex flex-wrap items-center gap-sm">
            <h2 id="plans-title" className="font-heading text-h2 text-primary">
              Search yourself
            </h2>
            <StatusChip>Self-service workspace</StatusChip>
          </div>
          <p className="mt-sm max-w-prose text-body-md text-text-secondary">
            Monthly plans for teams who want to watch pitches and choose who to ask. A separate workspace from
            MIYO Select, running on the test checkout during the beta. An extra unlock is{' '}
            <span className="tabular">{formatMoney(extra[cur], cur)}</span> + {tax} and does not expire.
          </p>
          <div
            tabIndex={0}
            role="region"
            aria-label="Plan comparison"
            className="mt-xl overflow-x-auto rounded-xl border border-outline bg-surface-card"
          >
            <table className="w-full min-w-[760px] text-left text-body-sm">
              <thead>
                <tr className="border-b border-outline align-bottom">
                  <td className="w-[26%] px-lg py-lg text-label-sm text-text-secondary">
                    Per month, + {tax}
                  </td>
                  {plans.map((p) => (
                    <th key={p.code} scope="col" data-testid={`plan-${p.code}`} className="px-lg py-lg">
                      <span className="block text-label-md text-text-secondary">{p.name}</span>
                      <span
                        data-testid={`price-${p.code}`}
                        className="tabular mt-xs block text-[1.5rem] font-bold leading-tight text-primary"
                      >
                        {price(p)}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {rows.map(([label, get]) => (
                  <tr key={label}>
                    <th scope="row" className="px-lg py-md font-normal text-on-surface">
                      {label}
                    </th>
                    {plans.map((p) => {
                      const v = get(p)
                      return (
                        <td key={p.code} className="tabular px-lg py-md text-on-surface">
                          {v === true ? (
                            <Check size={18} strokeWidth={2} className="text-success" aria-label="Included" />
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
                <tr>
                  <td />
                  {plans.map((p) => (
                    <td key={p.code} className="px-lg py-lg">
                      {p.code === 'ENTERPRISE' ? (
                        <LinkButton href="mailto:beta@miyoglobal.com" variant="ghost" size="sm">
                          Contact the team
                        </LinkButton>
                      ) : (
                        <LinkButton
                          href={p.code === 'FREE' ? '/login?next=/r/home' : '/login?next=/r/billing'}
                          variant="secondary"
                          size="sm"
                        >
                          {p.code === 'FREE' ? 'Start free' : `Choose ${p.name}`}
                        </LinkButton>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-md text-body-sm text-text-secondary">
            A company at the Basic check level can send two requests a month on any plan until its
            registration is checked.
          </p>
        </div>
      </section>

      <section aria-labelledby="price-faq" className="border-t border-outline py-3xl">
        <div className={cn(wrap, 'grid gap-xl lg:grid-cols-[1fr_2fr]')}>
          <h2 id="price-faq" className="font-heading text-h1 text-primary">
            Questions about price
          </h2>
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
    </>
  )
}
