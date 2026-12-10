'use client'

import { useState } from 'react'
import { Check, X } from '@/components/icons'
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
  return (
    <div className="space-y-12">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-display-lg-m text-navy-900 sm:text-display-lg">Pricing</h1>
          <p className="mt-2 max-w-prose text-body-lg text-stone-700">
            Pay for matches, not job posts. Candidates are always free.
          </p>
        </div>
        <div
          role="radiogroup"
          aria-label="Currency"
          className="inline-flex rounded-md border border-stone-300 bg-white p-1"
        >
          {(['INR', 'AED'] as const).map((c) => (
            <button
              key={c}
              role="radio"
              aria-checked={cur === c}
              onClick={() => setCur(c)}
              className={cn(
                'h-9 rounded-sm px-4 font-mono text-body-sm',
                cur === c ? 'bg-navy-900 text-white' : 'text-stone-700',
              )}
            >
              {c}
            </button>
          ))}
        </div>
      </header>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {plans.map((p) => (
          <li
            key={p.code}
            className={cn(
              'flex flex-col rounded-lg border bg-white p-6',
              p.code === 'GROWTH' ? 'border-navy-900' : 'border-stone-200',
            )}
            data-testid={`plan-${p.code}`}
          >
            <h2 className="text-h3 text-ink">{p.name}</h2>
            <p className="mt-3 font-mono text-h1 text-ink" data-testid={`price-${p.code}`}>
              {price(p)}
            </p>
            <p className="text-body-sm text-stone-600">
              {p.code === 'ENTERPRISE'
                ? 'Priced with you'
                : p.code === 'FREE'
                  ? 'No card needed'
                  : `/ month + ${tax}`}
            </p>
            <ul className="mt-4 flex-1 space-y-1.5 text-body-sm text-stone-800">
              <li>{p.unlocks === -1 ? 'Custom match requests' : `${p.unlocks} match requests a month`}</li>
              <li>
                {p.roles === -1
                  ? 'Unlimited open roles'
                  : `${p.roles} open ${p.roles === 1 ? 'role' : 'roles'}`}
              </li>
              <li>{p.seats === -1 ? 'Unlimited seats' : `${p.seats} ${p.seats === 1 ? 'seat' : 'seats'}`}</li>
            </ul>
            <div className="mt-6">
              {p.code === 'ENTERPRISE' ? (
                <a
                  href="mailto:beta@miyoglobal.com"
                  className="inline-flex h-10 w-full items-center justify-center rounded-md border border-stone-300 bg-white text-body-sm font-medium text-navy-900 hover:bg-stone-100"
                >
                  Talk to us
                </a>
              ) : (
                <LinkButton href="/login" variant={p.code === 'GROWTH' ? 'primary' : 'secondary'} full>
                  {p.code === 'FREE' ? 'Start free' : `Choose ${p.name}`}
                </LinkButton>
              )}
            </div>
          </li>
        ))}
      </ul>
      <p className="text-body text-stone-700">
        Extra unlocks:{' '}
        <span className="font-mono">
          {cur === 'INR' ? formatMoney(extraInr, 'INR') : formatMoney(extraAed, 'AED')}
        </span>{' '}
        each + {tax}. Purchased unlocks don&apos;t expire. Candidates: always free.
      </p>
      <section>
        <h2 className="mb-4 font-serif text-h2 text-navy-900">Compare plans</h2>
        <div
          tabIndex={0}
          role="region"
          aria-label="Plan comparison"
          className="relative overflow-x-auto rounded-lg border border-stone-200 bg-white"
        >
          <table className="w-full text-left text-body-sm">
            <thead>
              <tr className="border-b border-stone-200">
                <th className="px-4 py-3 font-medium text-stone-600">Feature</th>
                {plans.map((p) => (
                  <th key={p.code} className="px-4 py-3 font-medium text-stone-800">
                    {p.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, get]) => (
                <tr key={label} className="border-b border-stone-200 last:border-0">
                  <td className="px-4 py-3 text-stone-800">{label}</td>
                  {plans.map((p) => {
                    const v = get(p)
                    return (
                      <td key={p.code} className="px-4 py-3 font-mono">
                        {v === true ? (
                          <Check size={18} strokeWidth={1.5} className="text-success" aria-label="Included" />
                        ) : v === false ? (
                          <X
                            size={18}
                            strokeWidth={1.5}
                            className="text-stone-400"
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
      </section>
      <section>
        <h2 className="mb-4 font-serif text-h2 text-navy-900">Questions</h2>
        <dl className="grid gap-6 md:grid-cols-2">
          {FAQ.map(([q, a]) => (
            <div key={q}>
              <dt className="text-h3 text-ink">{q}</dt>
              <dd className="mt-1 max-w-prose text-body text-stone-700">{a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  )
}
