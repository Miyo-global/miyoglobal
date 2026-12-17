'use client'

import Link from 'next/link'
import { Check, Lock } from '@/components/icons'
import { PageTop } from '@/components/candidate/PageTop'
import { ProfileView } from '@/components/domain/ProfileView'
import { LinkButton } from '@/components/ui/Button'
import { cn } from '@/lib/cn'
import type { CandidateView } from '@/lib/views'

export function PreviewToggle({
  mode,
  company,
  before,
  after,
  watermark,
  textFirst,
  hasResume,
}: {
  mode: 'before' | 'after'
  company: string
  before: CandidateView
  after: CandidateView
  watermark: string
  textFirst: boolean
  hasResume: boolean
}) {
  const v = mode === 'before' ? before : after
  const shared = mode === 'after'
  const rows: [string, boolean][] = [
    [
      textFirst ? 'Pitch transcript (text-first: no video or photo)' : 'Pitch video, transcript and photo',
      true,
    ],
    ['First name, title, city, experience and notice', true],
    ['Skills, published scores and work descriptions', true],
    ['Pay as a band against the role', true],
    ['Full name (surname included)', shared],
    ['Email, phone, LinkedIn and portfolio', shared],
    ['Employer names', shared],
    [hasResume ? 'Résumé' : 'Résumé (not uploaded)', shared && hasResume],
    ['Expected pay as a number', shared],
  ]
  return (
    <div className="flex flex-col gap-lg">
      <PageTop
        title="Preview as a company"
        actions={
          <LinkButton href="/c/profile" variant="secondary" size="sm">
            Edit profile
          </LinkButton>
        }
      >
        This is what {company} would see, {shared ? 'after you accept a match' : 'before you accept a match'}.
      </PageTop>
      <div
        role="tablist"
        aria-label="View"
        className="grid grid-cols-2 rounded-xl border border-outline bg-surface-card p-xs"
      >
        {(['before', 'after'] as const).map((m) => (
          <Link
            key={m}
            role="tab"
            aria-selected={mode === m}
            href={`/c/profile/preview?mode=${m}`}
            className={cn(
              'flex min-h-[44px] items-center justify-center rounded-[10px] px-md text-label-md',
              mode === m ? 'bg-primary text-on-primary' : 'text-on-surface hover:bg-surface',
            )}
          >
            {m === 'before' ? 'Before match' : 'After match'}
          </Link>
        ))}
      </div>
      <section className="rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">
        <h2 className="font-heading text-title-lg text-primary">
          {shared ? 'Shared once you accept' : 'What stays private'}
        </h2>
        <p className="mt-xs text-body-sm text-text-secondary">
          {shared
            ? 'Only the company whose match you accept gets these, for that role.'
            : 'Companies decide whether to ask from your pitch and work evidence alone.'}
          {textFirst && ' Text-first review is on, so no company sees your video or photo.'}
        </p>
        <ul className="mt-md divide-y divide-outline">
          {rows.map(([label, on]) => (
            <li key={label} className="flex items-start gap-md py-sm text-body-sm">
              {on ? (
                <Check
                  size={18}
                  strokeWidth={2}
                  className="mt-[2px] shrink-0 text-success"
                  aria-label="Visible"
                />
              ) : (
                <Lock
                  size={18}
                  strokeWidth={1.8}
                  className="mt-[2px] shrink-0 text-text-secondary"
                  aria-label="Hidden"
                />
              )}
              <span className={on ? 'text-on-surface' : 'text-text-secondary'}>{label}</span>
            </li>
          ))}
        </ul>
      </section>
      <div className="rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">
        <ProfileView v={v} watermark={watermark} stacked nameAs="h2" />
      </div>
    </div>
  )
}
