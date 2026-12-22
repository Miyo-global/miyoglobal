'use client'

import { useMemo, useRef, useState } from 'react'
import { Check, Plus, Search, X } from '@/components/icons'
import { Field, Input, Select } from '@/components/ui/Field'
import { cn } from '@/lib/cn'
import { SKILL_LEVEL_LABEL } from '@/lib/types'
import type { CatalogSkill, SkillPick } from './answers'

const SUGGEST: Record<string, string[]> = {
  ENGINEERING: ['Frontend', 'Backend', 'Languages', 'Mobile'],
  DATA: ['Data', 'Languages'],
  DESIGN: ['Design'],
  PRODUCT: ['Management', 'Design'],
  QA: ['Testing', 'Languages'],
  DEVOPS: ['Cloud', 'Languages'],
  HEALTHCARE: ['Healthcare', 'Data'],
  OPERATIONS: ['Operations', 'Management'],
  LANGUAGE: ['Language'],
}
const MAX = 8

export function SkillPicker({
  value,
  onChange,
  catalog,
  family,
  error,
}: {
  value: SkillPick[]
  onChange: (next: SkillPick[]) => void
  catalog: CatalogSkill[]
  family: string
  error?: string
}) {
  const [q, setQ] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const full = value.length >= MAX
  const results = useMemo(() => {
    const t = q.trim().toLowerCase()
    if (t) return catalog.filter((s) => s.name.toLowerCase().includes(t)).slice(0, 8)
    const order = SUGGEST[family] ?? []
    const rank = (s: CatalogSkill) => (order.includes(s.category) ? order.indexOf(s.category) : order.length)
    return [...catalog].sort((a, b) => rank(a) - rank(b)).slice(0, 8)
  }, [q, catalog, family])
  const has = (id: string) => value.some((s) => s.skillId === id)
  const toggle = (s: CatalogSkill) => {
    if (has(s.id)) onChange(value.filter((k) => k.skillId !== s.id))
    else if (!full)
      onChange([...value, { skillId: s.id, name: s.name, hasExam: s.hasExam, level: 3, years: 1 }])
    if (q) {
      setQ('')
      search.current?.focus()
    }
  }
  const patch = (id: string, p: Partial<SkillPick>) =>
    onChange(value.map((k) => (k.skillId === id ? { ...k, ...p } : k)))
  const exams = value.filter((s) => s.hasExam).map((s) => s.name)

  return (
    <div className="space-y-6">
      <div>
        <Field label="Find a skill" error={error}>
          {(p) => (
            <div className="relative">
              <Search
                size={18}
                strokeWidth={1.5}
                className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary"
                aria-hidden
              />
              <Input
                {...p}
                ref={search}
                value={q}
                autoComplete="off"
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key !== 'Enter' || !q.trim()) return
                  e.preventDefault()
                  if (results[0]) toggle(results[0])
                }}
                className="pl-10"
              />
            </div>
          )}
        </Field>
        {results.length ? (
          <ul
            className="mt-3 flex flex-wrap gap-2"
            aria-label={q.trim() ? 'Skill results' : 'Suggested skills'}
          >
            {results.map((s) => {
              const on = has(s.id)
              const Icon = on ? Check : Plus
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    disabled={full && !on}
                    onClick={() => toggle(s)}
                    className={cn(
                      'inline-flex h-11 items-center gap-1.5 rounded-[10px] border px-3 text-body-sm font-medium transition-colors duration-fast disabled:cursor-not-allowed disabled:opacity-40',
                      on
                        ? 'border-primary bg-surface text-primary'
                        : 'border-field bg-surface-card text-on-surface hover:border-navy-500',
                    )}
                  >
                    {s.name}
                    <Icon size={16} strokeWidth={1.5} aria-hidden />
                  </button>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="mt-3 text-body-sm text-text-secondary" role="status">
            No skill called &quot;{q}&quot; yet. Pick the closest one; you can add detail in your pitch.
          </p>
        )}
      </div>

      {value.length > 0 && (
        <div>
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-h3 text-primary">How strong are you in each?</h2>
            <p className="text-body-sm tabular text-text-secondary" aria-live="polite">
              {value.length} of {MAX}
            </p>
          </div>
          <ul className="mt-2 divide-y divide-outline border-y border-outline">
            {value.map((s) => (
              <li key={s.skillId}>
                <div
                  role="group"
                  aria-label={s.name}
                  className="grid grid-cols-[1fr_72px_44px] items-end gap-x-3 gap-y-1 py-4 sm:grid-cols-[minmax(0,1fr)_160px_72px_44px]"
                >
                  <p className="col-span-3 font-medium text-on-surface sm:col-span-1 sm:self-center sm:pt-6">
                    {s.name}
                  </p>
                  <Field label="Level">
                    {(p) => (
                      <Select
                        {...p}
                        value={s.level}
                        onChange={(e) => patch(s.skillId, { level: Number(e.target.value) })}
                      >
                        {[1, 2, 3, 4, 5].map((l) => (
                          <option key={l} value={l}>
                            {l} {SKILL_LEVEL_LABEL[l]}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <Field label="Years">
                    {(p) => (
                      <Input
                        {...p}
                        inputMode="numeric"
                        className="tabular"
                        value={s.years}
                        onChange={(e) =>
                          patch(s.skillId, {
                            years: Math.min(40, Number(e.target.value.replace(/\D/g, '')) || 0),
                          })
                        }
                      />
                    )}
                  </Field>
                  <button
                    type="button"
                    aria-label={`Remove ${s.name}`}
                    className="mb-0.5 flex h-11 w-11 items-center justify-center rounded-[10px] text-text-secondary hover:bg-surface-container"
                    onClick={() => {
                      onChange(value.filter((k) => k.skillId !== s.skillId))
                      search.current?.focus()
                    }}
                  >
                    <X size={18} strokeWidth={1.5} />
                  </button>
                </div>
              </li>
            ))}
          </ul>
          {exams.length > 0 && (
            <p className="mt-3 text-body-sm text-text-secondary">
              {exams.join(', ')} {exams.length === 1 ? 'has' : 'have'} an exam you can take later.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
