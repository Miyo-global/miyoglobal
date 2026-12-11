'use client'

import Link from 'next/link'
import { ProfileView } from '@/components/domain/ProfileView'
import { Banner } from '@/components/ui/Misc'
import { cn } from '@/lib/cn'
import type { CandidateView } from '@/lib/views'

export function PreviewToggle({
  mode,
  company,
  before,
  after,
  watermark,
}: {
  mode: 'before' | 'after'
  company: string
  before: CandidateView
  after: CandidateView
  watermark: string
}) {
  const v = mode === 'before' ? before : after
  return (
    <div className="space-y-4">
      <div
        role="tablist"
        aria-label="View"
        className="inline-flex rounded border border-outline bg-surface-card p-1"
      >
        {(['before', 'after'] as const).map((m) => (
          <Link
            key={m}
            role="tab"
            aria-selected={mode === m}
            href={`/c/profile/preview?mode=${m}`}
            className={cn(
              'flex h-9 items-center rounded-sm px-3 text-body-sm font-medium',
              mode === m ? 'bg-primary text-on-primary' : 'text-on-surface',
            )}
          >
            {m === 'before' ? 'Before match' : 'After match'}
          </Link>
        ))}
      </div>
      <Banner tone="info">This is what {company} would see.</Banner>
      <ProfileView v={v} watermark={watermark} stacked />
    </div>
  )
}
