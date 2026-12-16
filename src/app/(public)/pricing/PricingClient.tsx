'use client'

import { useState } from 'react'
import { Check, X } from '@/components/icons'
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
    'No. This private beta uses a test checkout with example prices and sample invoices. No card is charged.',
  ],
]

const wrap = 'mx-auto w-full max-w-content px-lg sm:px-xl'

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
  return (
    <>
      <section className="border-b border-outline py-2xl lg:py-3xl">
        <div className={cn(wrap, 'flex flex-col justify-between gap-xl md:flex-row md:items-end')}>
          <div>
            <h1 className="font-headline text-display-lg-mobile text-primary sm:text-display-md">
              Pay for a shortlist, or search yourself.
            </h1>
            <p className="mt-md max-w-prose text-body-md text-on-surface">
              Candidates never pay. Prices are examples for this private beta, and every payment is a test.
            </p>
          </div>
          <div
            role="radiogroup"
            aria-label="Currency"
            className="inline-flex shrink-0 rounded bg-surface-container p-xs"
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
                  'min-h-[44px] rounded px-lg text-label-lg',
                  cur === c ? 'bg-primary text-on-primary' : 'text-on-surface',
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section
        id="select"
        aria-labelledby="select-title"
        className="border-b border-outline bg-surface-card py-3xl"
      >
        <div className={cn(wrap, 'grid gap-xl lg:grid-cols-[1fr_1fr] lg:gap-4xl')}>
          <div>
            <h2 id="select-title" className="font-headline text-headline-lg text-primary">
              MIYO Select
            </h2>
            <p className="mt-sm text-body-md text-on-surface">
              Our recruiters find, call and screen people for one role, then introduce 3 to 5 who want the
              interview.
            </p>
            <p className="mt-lg">
              <span data-testid="price-SELECT" className="font-headline text-display-md text-primary">
                {formatMoney(select[cur], cur)}
              </span>{' '}
              <span className="text-body-md text-text-secondary">per role + {tax}</span>
            </p>
            <div className="mt-lg">
              <LinkButton href="/login?next=/r/select" size="lg">
                Start a hiring brief
              </LinkButton>
            </div>
          </div>
          <dl className="divide-y divide-outline border-y border-outline text-body-md">
            {(
              [
                ['You get', '3 to 5 people, each checked against your three must-haves'],
                ['When', `Within seven days. ${SELECT_START}`],
                ['If we fall short', SELECT_REMEDY],
                ['On top', 'Tax only. No unlocks and no fee when you hire'],
              ] as const
            ).map(([k, v]) => (
              <div key={k} className="grid gap-xs py-md sm:grid-cols-[132px_1fr]">
                <dt className="text-text-secondary">{k}</dt>
                <dd className="text-on-surface">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section
        id="plans"
        aria-labelledby="plans-title"
        className="scroll-mt-[72px] border-b border-outline py-3xl"
      >
        <div className={wrap}>
          <h2 id="plans-title" className="font-headline text-headline-lg text-primary">
            Search yourself
          </h2>
          <p className="mt-sm max-w-prose text-body-md text-on-surface">
            Monthly plans for teams who want to watch pitches and choose who to ask. An extra unlock is{' '}
            {formatMoney(extra[cur], cur)} + {tax} and does not expire.
          </p>
          <div
            tabIndex={0}
            role="region"
            aria-label="Plan comparison"
            className="mt-xl overflow-x-auto rounded-md border border-outline bg-surface-card"
          >
            <table className="w-full min-w-[760px] text-left text-body-md">
              <thead>
                <tr className="border-b border-outline align-bottom">
                  <td className="w-[26%] px-lg py-lg text-body-sm text-text-secondary">Per month, + {tax}</td>
                  {plans.map((p) => (
                    <th key={p.code} scope="col" data-testid={`plan-${p.code}`} className="px-lg py-lg">
                      <span className="block text-title-md text-primary">{p.name}</span>
                      <span
                        data-testid={`price-${p.code}`}
                        className="mt-xs block font-headline text-[24px] leading-[30px] text-primary"
                      >
                        {price(p)}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map(([label, get]) => (
                  <tr key={label} className="border-b border-outline">
                    <th scope="row" className="px-lg py-md text-body-sm font-normal text-on-surface">
                      {label}
                    </th>
                    {plans.map((p) => {
                      const v = get(p)
                      return (
                        <td key={p.code} className="px-lg py-md">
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
                        <a href="mailto:beta@miyoglobal.com" className="text-label-lg text-primary underline">
                          Contact the team
                        </a>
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

      <section className="py-3xl">
        <div className={cn(wrap, 'grid gap-xl lg:grid-cols-[1fr_2fr]')}>
          <h2 className="font-headline text-headline-lg text-primary">Questions about price</h2>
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
    </>
  )
}
