'use client'

import { useState } from 'react'
import * as Tabs from '@radix-ui/react-tabs'
import { SAMPLE_PEOPLE } from '@/lib/sample-people'
import type { Persona, PersonaGroup } from '@/server/seed/personas'
import { Portrait } from '@/components/domain/Portrait'
import { Monogram } from '@/components/ui/Misc'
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
      className="rounded-md border border-outline bg-surface-card p-lg sm:p-xl"
    >
      <h2 id="sample-title" className="font-title text-title-lg text-primary">
        Explore with sample data
      </h2>
      <p className="mt-xs text-body-sm text-text-secondary">
        Everyone here is fictional. Pick a person to see MIYO the way they do. Nothing you do leaves this
        demo.
      </p>
      {error && (
        <p role="alert" className="mt-md rounded bg-danger-container p-md text-body-sm text-danger">
          {error}
        </p>
      )}
      <Tabs.Root defaultValue={start} className="mt-lg">
        <Tabs.List
          aria-label="Kind of account"
          className="grid grid-cols-3 gap-xs rounded bg-surface-container p-xs"
        >
          {GROUPS.map((g) => (
            <Tabs.Trigger
              key={g}
              value={g}
              className="min-h-[44px] rounded px-xs text-label-lg text-text-secondary data-[state=active]:bg-primary data-[state=active]:text-on-primary"
            >
              {g}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {GROUPS.map((g) => (
          <Tabs.Content key={g} value={g} className="mt-md">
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
                        className="group flex min-h-[72px] w-full items-center gap-md rounded px-xs py-md text-left hover:bg-surface disabled:opacity-60"
                      >
                        {portrait ? (
                          <Portrait src={portrait} size={48} className="rounded-full" />
                        ) : (
                          <Monogram
                            text={p.name
                              .split(' ')
                              .map((w) => w[0])
                              .slice(0, 2)
                              .join('')}
                            size={48}
                            className="font-body text-label-lg text-on-primary"
                          />
                        )}
                        <span className="min-w-0 flex-1">
                          <span className="block text-label-lg text-on-surface">{p.name}</span>
                          <span className="block text-body-sm text-text-secondary">{p.context}</span>
                          <span className="block text-body-sm text-on-surface">{p.scenario}</span>
                        </span>
                        <span className="shrink-0 text-label-lg text-primary underline-offset-4 group-hover:underline">
                          {busy === p.seedKey ? 'Opening' : 'Try this demo'}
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
