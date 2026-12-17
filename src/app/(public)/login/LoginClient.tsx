'use client'

import { useState } from 'react'
import * as Tabs from '@radix-ui/react-tabs'
import { SAMPLE_PEOPLE } from '@/lib/sample-people'
import type { Persona, PersonaGroup } from '@/server/seed/personas'
import { Portrait } from '@/components/domain/Portrait'
import { Banner, Monogram } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { ChevronRight } from '@/components/icons'
import { api } from '@/lib/api'

const GROUPS: PersonaGroup[] = ['Candidates', 'Companies', 'MIYO desk']

/** The sample accounts. Each card signs in as one fictional person; none of them can see a real account. */
export function SamplePicker({ personas, next }: { personas: Persona[]; next: string | null }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const start: PersonaGroup = next?.startsWith('/r/')
    ? 'Companies'
    : next?.startsWith('/admin')
      ? 'MIYO desk'
      : 'Candidates'

  const quick = async (seedKey: string) => {
    setBusy(seedKey)
    setError(null)
    const r = await api<{ redirectTo: string }>('/api/auth/quick-login', { json: { seedKey, next } })
    if (r.data) return void (window.location.href = r.data.redirectTo)
    setBusy(null)
    setError(r.error?.message ?? 'Sign-in failed. Try again.')
  }

  return (
    <section
      id="sample"
      aria-labelledby="sample-title"
      className="rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]"
    >
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <h2 id="sample-title" className="font-heading text-h2 text-primary">
          Explore with sample data
        </h2>
        <StatusChip tone="gold">Fictional people</StatusChip>
      </div>
      <p className="mt-xs text-body-sm text-text-secondary">
        Pick a person to see MIYO the way they do. Nothing you do here leaves the sample workspace, and the
        checkout is a test.
      </p>
      {error && (
        <Banner tone="danger" className="mt-md">
          {error}
        </Banner>
      )}
      <Tabs.Root defaultValue={start} className="mt-lg">
        <Tabs.List
          aria-label="Kind of account"
          className="grid grid-cols-3 gap-xs rounded-md bg-surface-container p-xs"
        >
          {GROUPS.map((g) => (
            <Tabs.Trigger
              key={g}
              value={g}
              className="min-h-[44px] rounded-[10px] px-xs text-[0.8125rem] font-semibold leading-tight sm:text-label-md text-text-secondary transition-colors duration-fast hover:text-primary data-[state=active]:bg-surface-card data-[state=active]:text-primary data-[state=active]:shadow-1"
            >
              {g}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {GROUPS.map((g) => (
          <Tabs.Content key={g} value={g} className="mt-sm">
            <ul className="divide-y divide-outline">
              {personas
                .filter((p) => p.group === g)
                .map((p) => {
                  const portrait = SAMPLE_PEOPLE.find((x) => x.key === p.seedKey)?.portrait
                  return (
                    <li key={p.seedKey}>
                      <button
                        type="button"
                        data-testid={`quick-login-${p.seedKey}`}
                        onClick={() => quick(p.seedKey)}
                        disabled={!!busy}
                        className="group -mx-sm flex min-h-[72px] w-[calc(100%+16px)] items-center gap-md rounded-md px-sm py-md text-left transition-colors duration-fast hover:bg-surface disabled:opacity-60"
                      >
                        {portrait ? (
                          <Portrait src={portrait} size={48} className="size-12 rounded-md" />
                        ) : (
                          <Monogram
                            text={p.name
                              .split(' ')
                              .map((w) => w[0])
                              .slice(0, 2)
                              .join('')}
                            size={48}
                          />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block font-heading text-title-md text-primary">{p.name}</span>
                          <span className="block text-label-sm text-text-secondary">{p.context}</span>
                          <span className="mt-xs block text-body-sm text-on-surface">{p.scenario}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-xs text-label-md text-primary">
                          <span className="sr-only sm:not-sr-only">
                            {busy === p.seedKey ? 'Opening' : 'Try this demo'}
                          </span>
                          <ChevronRight size={18} aria-hidden />
                        </span>
                      </button>
                    </li>
                  )
                })}
            </ul>
            {g === 'MIYO desk' && (
              <p className="mt-sm text-body-sm text-text-secondary">
                Both desk people have the same access. Their city is background, not a restriction.
              </p>
            )}
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </section>
  )
}
