'use client'

import { useState } from 'react'
import { CalendarCheck, Check, CheckCircle2 } from '@/components/icons'
import { cn } from '@/lib/cn'

const ON = 'px-lg py-sm min-h-[44px] rounded bg-primary text-on-primary text-label-lg'
const OFF =
  'px-lg py-sm min-h-[44px] rounded bg-surface-card border border-outline text-on-surface text-label-lg'

export function PreviewTabs() {
  const [tab, setTab] = useState(1)
  return (
    <section className="py-section border-b border-outline bg-surface-card">
      <div className="max-w-[1280px] mx-auto px-xl">
        <div className="max-w-2xl mb-2xl">
          <h2 className="font-headline text-display-md text-primary mb-md">
            From discovery to scheduled interview
          </h2>
          <p className="text-body-md text-text-secondary">
            Follow how Ananya R. progresses through a verified hiring workflow (sample demonstration).
          </p>
        </div>
        <div className="bg-surface border border-outline rounded-md p-xl">
          <div
            role="tablist"
            aria-label="Product walkthrough stages"
            className="flex flex-wrap gap-sm border-b border-outline pb-lg mb-xl"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 1}
              onClick={() => setTab(1)}
              className={tab === 1 ? ON : OFF}
            >
              1. Candidate card &amp; Fit
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 2}
              onClick={() => setTab(2)}
              className={tab === 2 ? ON : OFF}
            >
              2. Shortlist &amp; Match request
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 3}
              onClick={() => setTab(3)}
              className={tab === 3 ? ON : OFF}
            >
              3. Mutual acceptance &amp; Chat
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 4}
              onClick={() => setTab(4)}
              className={tab === 4 ? ON : OFF}
            >
              4. Interview scheduling
            </button>
          </div>

          <div
            role="tabpanel"
            className={cn('grid grid-cols-1 lg:grid-cols-12 gap-xl items-start', tab !== 1 && 'hidden')}
          >
            <div className="lg:col-span-7 bg-surface-card border border-outline rounded-md p-xl flex flex-col gap-md">
              <div className="flex items-center justify-between">
                <span className="text-title-md text-primary">Ananya R. · Senior React Developer</span>
                <span className="font-mono text-mono-md text-success tabular-nums">92% Fit Score</span>
              </div>
              <p className="text-body-sm text-text-secondary">
                Three understandable reasons for this fit score:
              </p>
              <ul className="flex flex-col gap-sm text-body-sm text-on-surface">
                <li className="flex items-center gap-sm">
                  <Check className="size-4 text-success" strokeWidth={1.75} aria-hidden />
                  Verified React (91/100) and TypeScript match 4 of 4 required skills.
                </li>
                <li className="flex items-center gap-sm">
                  <Check className="size-4 text-success" strokeWidth={1.75} aria-hidden />
                  Expected compensation is In-Band with ₹24L – ₹32L.
                </li>
                <li className="flex items-center gap-sm">
                  <Check className="size-4 text-success" strokeWidth={1.75} aria-hidden />
                  30-day notice period meets your 45-day maximum.
                </li>
              </ul>
            </div>
            <div className="lg:col-span-5 bg-surface-card border border-outline rounded-md p-xl flex flex-col gap-md">
              <span className="text-label-md text-text-secondary">Verified skill indicators</span>
              <div className="flex flex-wrap gap-sm">
                <span className="bg-gold-container text-on-gold-container px-sm py-xs rounded-sm text-label-sm">
                  React 18 · 91/100
                </span>
                <span className="bg-surface-container text-on-surface px-sm py-xs rounded-sm text-label-sm">
                  TypeScript · 6 yrs
                </span>
                <span className="bg-surface-container text-on-surface px-sm py-xs rounded-sm text-label-sm">
                  Next.js · 4 yrs
                </span>
              </div>
              <p className="text-body-sm text-text-secondary">
                Note: Role Fit Score reflects job alignment; Assessment Score reflects exam and interview
                evidence.
              </p>
            </div>
          </div>

          <div
            role="tabpanel"
            className={cn('grid grid-cols-1 lg:grid-cols-12 gap-xl', tab !== 2 && 'hidden')}
          >
            <div className="lg:col-span-6 bg-surface-card border border-outline rounded-md p-xl flex flex-col gap-md">
              <span className="text-label-md text-text-secondary">Role shortlist (Free)</span>
              <p className="text-title-md text-primary">3 shortlisted for Senior React Developer</p>
              <p className="text-body-sm text-text-secondary">
                Shortlisting is free. You only spend 1 unlock when you send a match request.
              </p>
            </div>
            <div className="lg:col-span-6 bg-surface-card border border-outline rounded-md p-xl flex flex-col gap-md">
              <span className="text-label-md text-on-gold-container">Match request (1 unlock)</span>
              <p className="text-body-sm text-on-surface">
                &#34;Hi Ananya, we enjoyed your React 18 migration pitch. Would love to discuss our checkout
                architecture role.&#34;
              </p>
              <span className="font-mono text-mono-sm text-text-secondary">
                Candidate has 48h to accept or decline
              </span>
            </div>
          </div>

          <div
            role="tabpanel"
            className={cn('grid grid-cols-1 lg:grid-cols-12 gap-xl', tab !== 3 && 'hidden')}
          >
            <div className="lg:col-span-6 bg-surface-card border border-outline rounded-md p-xl flex flex-col gap-md">
              <span className="inline-flex items-center gap-xs text-success text-label-md">
                <CheckCircle2 className="size-4" strokeWidth={1.75} aria-hidden />
                Mutual match confirmed
              </span>
              <p className="text-title-md text-primary">Ananya Rao — Identity revealed</p>
              <p className="text-body-sm text-text-secondary font-mono">
                ananya.rao@example.in · +91 98XXX XXXXX
              </p>
            </div>
            <div className="lg:col-span-6 bg-surface-card border border-outline rounded-md p-xl flex flex-col gap-md">
              <span className="text-label-md text-text-secondary">Recruiter 48h reply SLA</span>
              <p className="text-body-sm text-on-surface">
                Direct chat unlocked. Send your first reply within 48 hours to maintain your Reliability
                score.
              </p>
            </div>
          </div>

          <div
            role="tabpanel"
            className={cn('grid grid-cols-1 lg:grid-cols-12 gap-xl', tab !== 4 && 'hidden')}
          >
            <div className="lg:col-span-12 bg-surface-card border border-outline rounded-md p-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-lg">
              <div className="flex flex-col gap-xs">
                <span className="text-label-md text-text-secondary">
                  Technical Interview · 45 min · Video call (IST)
                </span>
                <p className="text-title-md text-primary">Confirmed: Thursday, 14 Dec · 11:00 AM IST</p>
                <p className="text-body-sm text-text-secondary">
                  Ananya selected Slot 2 from 3 proposed times. Calendar invite ready.
                </p>
              </div>
              <span className="inline-flex items-center gap-xs bg-success-container text-on-success-container px-md py-sm rounded-sm text-label-md">
                <CalendarCheck className="size-4" strokeWidth={1.75} aria-hidden />
                Interview scheduled
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
