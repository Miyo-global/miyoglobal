'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox, Field, Input, Textarea } from '@/components/ui/Field'
import { Banner, Card } from '@/components/ui/Misc'
import { PayBandChip } from '@/components/ui/Chips'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import type { PayBand } from '@/lib/types'

type Entry = {
  id: string
  name: string
  title: string
  rank: number
  score: number
  whyPicked: string
  strengths: string[]
  worthAsking: string[]
  confirmed: boolean
  decision: string
}
type Hit = {
  candidateId: string
  name: string
  title: string
  city: string
  fit: number
  band: PayBand
  why: string[]
  taken: boolean
}

export function SelectEditor({
  id,
  status,
  stats: s0,
  entries,
  brief,
}: {
  brief?: React.ReactNode
  id: string
  status: string
  stats: { scored: number; contacted: number; interested: number; screened: number }
  entries: Entry[]
}) {
  const [stats, setStats] = useState(s0)
  const [q, setQ] = useState({ skill: '', city: '', minFit: '50' })
  const [hits, setHits] = useState<Hit[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const toast = useToast()
  const editable = ['SUBMITTED', 'IN_PROGRESS'].includes(status)
  const reload = () => location.reload()
  const search = async () => {
    const r = await api<Hit[]>(`/api/admin/select/${id}/search?${new URLSearchParams(q)}`)
    setHits(r.data ?? [])
  }
  return (
    <div className="flex flex-col gap-xl">
      {err && <Banner tone="danger">{err}</Banner>}
      <div className="grid items-start gap-xl lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="flex flex-col gap-xl">
          {brief}
          <Card>
            <h2 className="font-headline text-title-lg text-primary">Search stats</h2>
            <div className="mt-md grid grid-cols-2 gap-md">
              {(['scored', 'contacted', 'interested', 'screened'] as const).map((k) => (
                <Field key={k} label={k[0].toUpperCase() + k.slice(1)}>
                  {(p) => (
                    <Input
                      {...p}
                      inputMode="numeric"
                      className="font-mono"
                      value={stats[k]}
                      onChange={(e) =>
                        setStats({ ...stats, [k]: Number(e.target.value.replace(/\D/g, '')) || 0 })
                      }
                    />
                  )}
                </Field>
              ))}
              <div className="col-span-2 flex justify-end">
                <Button
                  variant="secondary"
                  onClick={async () => {
                    const r = await api(`/api/admin/select/${id}/stats`, { method: 'PATCH', json: stats })
                    if (r.error) setErr(r.error.message)
                    else toast.show('Stats saved.')
                  }}
                >
                  Save stats
                </Button>
              </div>
            </div>
          </Card>
          {editable && (
            <Card>
              <h2 className="font-headline text-title-lg text-primary">Search candidate pool</h2>
              <div className="mt-md grid grid-cols-2 gap-md">
                <Field label="Skill">
                  {(p) => (
                    <Input {...p} value={q.skill} onChange={(e) => setQ({ ...q, skill: e.target.value })} />
                  )}
                </Field>
                <Field label="City">
                  {(p) => (
                    <Input {...p} value={q.city} onChange={(e) => setQ({ ...q, city: e.target.value })} />
                  )}
                </Field>
                <Field label="Minimum fit">
                  {(p) => (
                    <Input
                      {...p}
                      inputMode="numeric"
                      className="font-mono"
                      value={q.minFit}
                      onChange={(e) => setQ({ ...q, minFit: e.target.value })}
                    />
                  )}
                </Field>
                <div className="flex items-end justify-end">
                  <Button variant="primary" onClick={search}>
                    Search
                  </Button>
                </div>
              </div>
              {hits && (
                <ul className="mt-md divide-y divide-outline">
                  {hits.map((h) => (
                    <li key={h.candidateId} className="flex flex-wrap items-center gap-sm py-md">
                      <div className="min-w-0 flex-1">
                        <p className="text-label-lg font-semibold text-on-surface">{h.name}</p>
                        <p className="text-body-sm text-text-secondary">
                          {h.title} · {h.city} · {h.why.join(' · ')}
                        </p>
                      </div>
                      <span className="font-mono text-mono-sm">Fit {h.fit}%</span>
                      <PayBandChip band={h.band} />
                      {h.taken ? (
                        <span className="text-body-sm text-text-secondary">
                          Already in a match for this role
                        </span>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={entries.length >= 5}
                          onClick={async () => {
                            const r = await api(`/api/admin/select/${id}/entries`, {
                              json: { candidateId: h.candidateId },
                            })
                            if (r.error) return setErr(r.error.message)
                            reload()
                          }}
                        >
                          Add to shortlist
                        </Button>
                      )}
                    </li>
                  ))}
                  {!hits.length && (
                    <li className="py-2 text-body-sm text-on-surface">No published candidates match.</li>
                  )}
                </ul>
              )}
            </Card>
          )}
        </div>
        <section className="flex flex-col gap-md rounded-md border border-outline bg-surface-card p-xl">
          <div className="flex flex-wrap items-center justify-between gap-md border-b border-outline pb-md">
            <h2 className="font-headline text-headline-md text-primary">
              Ranked shortlist builder{' '}
              <span className="font-mono text-text-secondary">({entries.length} / 5)</span>
            </h2>
            <span
              className={
                entries.length >= 3 && entries.every((x) => x.confirmed)
                  ? 'rounded-sm bg-success-container px-sm py-[2px] text-label-sm text-on-success-container'
                  : 'rounded-sm bg-warning-container px-sm py-[2px] text-label-sm text-on-warning-container'
              }
            >
              Consent {entries.filter((x) => x.confirmed).length}/{entries.length}
            </span>
          </div>
          {entries.map((e) => (
            <EntryEditor key={e.id} reqId={id} e={e} editable={editable} total={entries.length} />
          ))}
          {!entries.length && (
            <p className="text-body-md text-on-surface">No candidates yet. Search the pool and add 3 to 5.</p>
          )}
          <p className="text-body-sm text-text-secondary">
            Consent rule: candidates must opt in to this brief before their ranked profile is published.
          </p>
        </section>
      </div>
      {editable && (
        <div className="flex flex-wrap justify-end gap-md">
          <Button
            variant="danger"
            onClick={async () => {
              const r = await api(`/api/admin/select/${id}/close`, {
                json: { outcome: 'CANCELLED', refund: true },
              })
              if (r.error) return setErr(r.error.message)
              reload()
            }}
          >
            Issue refund and close
          </Button>
          <Button
            variant="primary"
            onClick={async () => {
              const r = await api(`/api/admin/select/${id}/publish`, { method: 'POST' })
              if (r.error) return setErr(`${r.error.code}: ${r.error.message}`)
              toast.show('Shortlist published. The company is notified.')
              setTimeout(reload, 500)
            }}
          >
            Publish shortlist to employer
          </Button>
        </div>
      )}
    </div>
  )
}

function EntryEditor({
  reqId,
  e,
  editable,
  total,
}: {
  reqId: string
  e: Entry
  editable: boolean
  total: number
}) {
  const [v, setV] = useState({
    whyPicked: e.whyPicked,
    strengths: [...e.strengths, '', '', ''].slice(0, 3),
    worthAsking: [...e.worthAsking, '', '', ''].slice(0, 3),
    confirmed: e.confirmed,
    rank: e.rank,
  })
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const save = async () => {
    setBusy(true)
    const r = await api(`/api/admin/select/${reqId}/entries/${e.id}`, {
      method: 'PATCH',
      json: { ...v, strengths: v.strengths.filter(Boolean), worthAsking: v.worthAsking.filter(Boolean) },
    })
    setBusy(false)
    if (r.error) toast.show(r.error.message, { tone: 'error' })
    else toast.show(`${e.name} saved.`)
  }
  return (
    <Card testId="entry-editor" className="p-lg sm:p-lg">
      <div className="flex flex-wrap items-center gap-md">
        <span className="flex size-8 items-center justify-center rounded bg-primary font-mono text-mono-sm text-on-primary">
          #{v.rank}
        </span>
        <div className="min-w-0">
          <p className="text-label-lg font-semibold text-on-surface">{e.name}</p>
          <p className="text-body-sm text-text-secondary">
            {e.title} · Score <span className="font-mono">{e.score}</span>
          </p>
        </div>
        <span
          className={
            v.confirmed
              ? 'ml-auto rounded-sm bg-success-container px-sm py-[2px] text-label-sm text-on-success-container'
              : 'ml-auto rounded-sm bg-warning-container px-sm py-[2px] text-label-sm text-on-warning-container'
          }
        >
          {v.confirmed ? 'Consent confirmed' : 'Awaiting consent'}
        </span>
        {e.decision !== 'PENDING' && (
          <span className="text-body-sm text-text-secondary">Company: {e.decision.toLowerCase()}</span>
        )}
      </div>
      {editable && (
        <div className="mt-3 space-y-3">
          <Field label="Why we picked them" counter={{ value: v.whyPicked.length, max: 300 }}>
            {(p) => (
              <Textarea
                {...p}
                value={v.whyPicked}
                maxLength={300}
                onChange={(ev) => setV({ ...v, whyPicked: ev.target.value })}
                rows={2}
              />
            )}
          </Field>
          <div className="grid gap-3 sm:grid-cols-2">
            <fieldset>
              <legend className="text-label-md text-on-surface">Strengths (up to 3)</legend>
              {v.strengths.map((s, i) => (
                <Input
                  key={i}
                  aria-label={`Strength ${i + 1}`}
                  className="mt-1"
                  value={s}
                  onChange={(ev) =>
                    setV({ ...v, strengths: v.strengths.map((x, j) => (j === i ? ev.target.value : x)) })
                  }
                />
              ))}
            </fieldset>
            <fieldset>
              <legend className="text-label-md text-on-surface">Worth asking about (up to 3)</legend>
              {v.worthAsking.map((s, i) => (
                <Input
                  key={i}
                  aria-label={`Worth asking ${i + 1}`}
                  className="mt-1"
                  value={s}
                  onChange={(ev) =>
                    setV({ ...v, worthAsking: v.worthAsking.map((x, j) => (j === i ? ev.target.value : x)) })
                  }
                />
              ))}
            </fieldset>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Checkbox
              label="Candidate confirmed interest"
              checked={v.confirmed}
              onChange={(ev) => setV({ ...v, confirmed: ev.target.checked })}
            />
            <Field label="Rank" className="w-24">
              {(p) => (
                <Input
                  {...p}
                  inputMode="numeric"
                  className="font-mono"
                  value={v.rank}
                  onChange={(ev) =>
                    setV({
                      ...v,
                      rank: Math.max(1, Math.min(total, Number(ev.target.value.replace(/\D/g, '')) || 1)),
                    })
                  }
                />
              )}
            </Field>
            <Button size="sm" variant="primary" loading={busy} onClick={save}>
              Save
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={async () => {
                await api(`/api/admin/select/${reqId}/entries/${e.id}`, { method: 'DELETE' })
                location.reload()
              }}
            >
              Remove
            </Button>
          </div>
        </div>
      )}
    </Card>
  )
}
