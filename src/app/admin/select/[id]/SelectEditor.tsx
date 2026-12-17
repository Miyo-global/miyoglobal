'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Banner, Card } from '@/components/ui/Misc'
import { PayBandChip, StatusChip } from '@/components/ui/Chips'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import type { PayBand } from '@/lib/types'

type Answer = {
  block: string | null
  source: string | null
  evidenceRef: string | null
  decidedAt: string | null
}
type Entry = {
  id: string
  name: string
  title: string
  rank: number
  score: number
  whyPicked: string
  strengths: string[]
  worthAsking: string[]
  evidence: { criterion: string; evidence: string }[]
  availability: string
  checked: string | null
  decision: string
  passReason: string | null
  published: boolean
  block: string | null
  lost: boolean
  missing: string[]
  shortlist: Answer
  introduction: Answer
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
type Stats = { scored: number; contacted: number; interested: number; screened: number }

const ANSWER: Record<string, string> = {
  NOT_ASKED: 'Not asked',
  WAITING: 'Waiting for their answer',
  DECLINED: 'Said no',
  WITHDRAWN: 'Withdrew',
  EXPIRED: 'Ran out, ask again',
  OLD_BRIEF: 'Agreed to an older brief, ask again',
}
const PERSON: Record<string, string> = {
  ACCOUNT: 'Their account is closed or suspended.',
  HIDDEN: 'Their profile is paused, so they cannot be shown.',
  BLOCKED: 'They blocked this company, so they cannot be shown.',
}
const STAT_LABEL: Record<keyof Stats, string> = {
  scored: 'Profiles looked at',
  contacted: 'Contacted',
  interested: 'Interested',
  screened: 'Screened',
}

export function SelectEditor({
  id,
  status,
  editable,
  mustHaves,
  stats: s0,
  entries,
  brief,
}: {
  id: string
  status: string
  editable: boolean
  mustHaves: string[]
  stats: Stats
  entries: Entry[]
  brief: React.ReactNode
}) {
  const [stats, setStats] = useState(s0)
  const [q, setQ] = useState({ skill: '', city: '', minFit: '50' })
  const [hits, setHits] = useState<Hit[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [closing, setClosing] = useState(false)
  const [outcome, setOutcome] = useState('NO_HIRE')
  const [refund, setRefund] = useState('no')
  const toast = useToast()
  const router = useRouter()
  // Fetches fresh data without throwing away text still being typed in other cards.
  const reload = () => router.refresh()
  const open = !['CLOSED', 'CANCELLED', 'AWAITING_PAYMENT'].includes(status)
  const fresh = entries.filter((e) => !e.published)
  const showable = entries.filter((e) => !e.lost)

  const run = async (key: string, url: string, init: Parameters<typeof api>[1]) => {
    setBusy(key)
    setErr(null)
    const r = await api(url, init)
    setBusy(null)
    if (r.error) setErr(r.error.message)
    return !r.error
  }

  return (
    <div className="flex flex-col gap-xl">
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.35fr)]">
        <div className="flex min-w-0 flex-col gap-5">
          {editable && (
            <Card>
              <h2 className="font-heading text-h2 text-primary">Find people</h2>
              <p className="mt-xs text-body-sm text-text-secondary">
                Published candidates ranked by fit to this brief. Add the strongest to the shortlist.
              </p>
              <form
                className="mt-md grid grid-cols-2 gap-md"
                onSubmit={async (e) => {
                  e.preventDefault()
                  setBusy('search')
                  const r = await api<Hit[]>(`/api/admin/select/${id}/search?${new URLSearchParams(q)}`)
                  setBusy(null)
                  if (r.error) setErr(r.error.message)
                  else setHits(r.data ?? [])
                }}
              >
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

                      value={q.minFit}
                      onChange={(e) => setQ({ ...q, minFit: e.target.value })}
                    />
                  )}
                </Field>
                <div className="flex items-end">
                  <Button type="submit" full loading={busy === 'search'}>
                    Search
                  </Button>
                </div>
              </form>
              {hits && (
                <ul className="mt-md divide-y divide-outline">
                  {hits.map((h) => (
                    <li key={h.candidateId} className="flex flex-wrap items-center gap-sm py-md">
                      <div className="min-w-0 flex-1">
                        <p className="text-label-lg text-on-surface">{h.name}</p>
                        <p className="text-body-sm text-text-secondary">
                          {h.title} · {h.city} · {h.why.join(' · ')}
                        </p>
                        <p className="mt-xs flex items-center gap-sm text-body-sm">
                          Fit {h.fit}% <PayBandChip band={h.band} />
                        </p>
                      </div>
                      {h.taken ? (
                        <span className="text-body-sm text-text-secondary">Already used for this role</span>
                      ) : (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={showable.length >= 5}
                          loading={busy === h.candidateId}
                          onClick={async () => {
                            if (
                              await run(h.candidateId, `/api/admin/select/${id}/entries`, {
                                json: { candidateId: h.candidateId },
                              })
                            ) {
                              setHits(hits.map((x) => (x === h ? { ...x, taken: true } : x)))
                              reload()
                            }
                          }}
                        >
                          Add to shortlist
                        </Button>
                      )}
                    </li>
                  ))}
                  {!hits.length && (
                    <li className="py-sm text-body-sm text-on-surface">No published candidates match.</li>
                  )}
                </ul>
              )}
            </Card>
          )}
          {open && (
            <Card>
              <h2 className="font-heading text-title-lg text-primary">Progress the company sees</h2>
              <div className="mt-md grid grid-cols-2 gap-md">
                {(Object.keys(STAT_LABEL) as (keyof Stats)[]).map((k) => (
                  <Field key={k} label={STAT_LABEL[k]}>
                    {(p) => (
                      <Input
                        {...p}
                        inputMode="numeric"

                        value={stats[k]}
                        onChange={(e) =>
                          setStats({ ...stats, [k]: Number(e.target.value.replace(/\D/g, '')) || 0 })
                        }
                      />
                    )}
                  </Field>
                ))}
              </div>
              <Button
                className="mt-md"
                variant="secondary"
                loading={busy === 'stats'}
                onClick={async () => {
                  if (await run('stats', `/api/admin/select/${id}/stats`, { method: 'PATCH', json: stats }))
                    toast.show('Progress saved.')
                }}
              >
                Save progress
              </Button>
              <form
                className="mt-lg border-t border-outline pt-lg"
                onSubmit={async (e) => {
                  e.preventDefault()
                  if (await run('contact', `/api/admin/select/${id}/contact`, { json: { note } })) {
                    setNote('')
                    reload()
                  }
                }}
              >
                <Field
                  label="Log a contact"
                  helper="Who you spoke to and what was agreed. Kept in the audit log."
                >
                  {(p) => (
                    <Input
                      {...p}
                      required
                      maxLength={300}
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                    />
                  )}
                </Field>
                <Button className="mt-sm" type="submit" variant="secondary" loading={busy === 'contact'}>
                  Log contact
                </Button>
              </form>
            </Card>
          )}
          {brief}
        </div>
        <section className="flex min-w-0 flex-col gap-lg" aria-labelledby="builder">
          <div>
            <h2 id="builder" className="font-heading text-h2 text-primary">
              Shortlist, {showable.length} of 3 to 5
            </h2>
            <p className="text-body-sm text-text-secondary">
              Nobody is shown until they said yes and every part of their card is filled in.
            </p>
          </div>
          {entries.map((e) => (
            <EntryEditor
              key={e.id}
              reqId={id}
              e={e}
              mustHaves={mustHaves}
              editable={editable && !e.published}
              canAsk={open && (e.published || editable)}
              total={entries.length}
            />
          ))}
          {!entries.length && (
            <p className="rounded-xl border border-dashed border-outline-strong bg-surface-card px-5 py-lg text-body-md text-text-secondary">
              {editable ? 'No one added yet. Search and add 3 to 5 people.' : 'No one added yet.'}
            </p>
          )}
          {err && <Banner tone="danger">{err}</Banner>}
          {open && (
            <div className="flex flex-wrap items-center justify-end gap-md rounded-xl border border-outline bg-surface-card px-5 py-md">
              <Button variant="secondary" onClick={() => setClosing(true)}>
                Close order
              </Button>
              {editable && (
                <Button
                  loading={busy === 'publish'}
                  disabled={!fresh.length}
                  onClick={async () => {
                    if (await run('publish', `/api/admin/select/${id}/publish`, { method: 'POST' })) {
                      toast.show('Shortlist published. The company is notified.')
                      setTimeout(reload, 500)
                    }
                  }}
                >
                  {status === 'SHORTLIST_READY' ? 'Publish replacement' : 'Publish shortlist'}
                </Button>
              )}
            </div>
          )}
        </section>
      </div>
      <Sheet
        open={closing}
        onOpenChange={setClosing}
        title="Close this order"
        description="How it ended and whether the fee goes back are two separate decisions."
        footer={
          <>
            <Button variant="secondary" onClick={() => setClosing(false)}>
              Keep it open
            </Button>
            <Button
              loading={busy === 'close'}
              onClick={async () => {
                const ok = await run('close', `/api/admin/select/${id}/close`, {
                  json: { outcome, refund: refund === 'yes' },
                })
                setClosing(false)
                if (ok) reload()
              }}
            >
              Close order
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-lg">
          <Field label="How did it end?">
            {(p) => (
              <Select {...p} value={outcome} onChange={(e) => setOutcome(e.target.value)}>
                <option value="HIRED">Someone was hired</option>
                <option value="NO_HIRE">Delivered, nobody hired</option>
                <option value="CANCELLED">Cancelled or not delivered</option>
              </Select>
            )}
          </Field>
          <Field label="Refund the fee?">
            {(p) => (
              <Select {...p} value={refund} onChange={(e) => setRefund(e.target.value)}>
                <option value="no">No</option>
                <option value="yes">Yes, refund the test payment in full</option>
              </Select>
            )}
          </Field>
        </div>
      </Sheet>
    </div>
  )
}

const pad = (a: string[]) => [...a, '', '', ''].slice(0, 3)

function EntryEditor({
  reqId,
  e,
  mustHaves,
  editable,
  canAsk,
  total,
}: {
  reqId: string
  e: Entry
  mustHaves: string[]
  editable: boolean
  /** Permission can run out after publication, so asking again stays possible. */
  canAsk: boolean
  total: number
}) {
  const [v, setV] = useState({
    whyPicked: e.whyPicked,
    strengths: pad(e.strengths),
    worthAsking: pad(e.worthAsking),
    evidence: mustHaves.map((m) => e.evidence.find((x) => x.criterion === m)?.evidence ?? ''),
    availability: e.availability,
  })
  // Only set when the desk moves this card, so saving text never undoes a move made from another card.
  const [rank, setRank] = useState<number | null>(null)
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [record, setRecord] = useState<null | 'SHORTLIST' | 'INTRODUCTION'>(null)
  const [granted, setGranted] = useState('yes')
  const [ref, setRef] = useState('')
  const toast = useToast()
  const base = `/api/admin/select/${reqId}/entries/${e.id}`
  const person = e.block && PERSON[e.block]

  const call = async (key: string, url: string, init: Parameters<typeof api>[1]) => {
    setBusy(key)
    setError(null)
    const r = await api(url, init)
    setBusy(null)
    if (r.error) setError(r.error.message)
    return !r.error
  }
  const list = (name: 'strengths' | 'worthAsking', legend: string, item: string) => (
    <fieldset>
      <legend className="text-label-md text-on-surface">{legend}</legend>
      {v[name].map((s, i) => (
        <Input
          key={i}
          aria-label={`${item} ${i + 1}`}
          className="mt-xs"
          maxLength={name === 'strengths' ? 80 : 120}
          value={s}
          onChange={(ev) => setV({ ...v, [name]: v[name].map((x, j) => (j === i ? ev.target.value : x)) })}
        />
      ))}
    </fieldset>
  )

  return (
    <Card testId="entry-editor" as="article">
      <div className="flex flex-wrap items-start justify-between gap-md">
        <div className="min-w-0">
          <h3 className="font-heading text-title-md text-primary">
            {e.rank}. {e.name}
          </h3>
          <p className="text-body-sm text-text-secondary">
            {e.title} · fit {e.score}%
          </p>
        </div>
        <StatusChip
          tone={e.block ? 'warning' : e.published ? 'success' : e.missing.length ? 'neutral' : 'success'}
        >
          {e.block
            ? e.published
              ? 'Hidden from the company'
              : 'Cannot be shown yet'
            : e.published
              ? 'Published'
              : e.missing.length
                ? 'Needs details'
                : 'Ready'}
        </StatusChip>
      </div>
      {person && <p className="mt-sm text-body-sm text-danger">{person}</p>}
      {e.decision !== 'PENDING' && (
        <p className="mt-sm text-body-sm text-on-surface">
          {e.decision === 'PASS' ? `Company passed: ${e.passReason}` : 'Company asked to interview them.'}
        </p>
      )}
      <ul className="mt-md grid gap-sm sm:grid-cols-2" aria-label="Permissions">
        {(
          [
            ['SHORTLIST', 'Show them to the company', e.shortlist],
            ['INTRODUCTION', 'Introduce them for an interview', e.introduction],
          ] as const
        ).map(([kind, label, a]) => (
          <li
            key={kind}
            className={`flex flex-col gap-xs rounded-lg border px-md py-sm text-body-sm ${a.block ? 'border-warning-border/70 bg-warning-container/50' : 'border-success-border/70 bg-success-container/50'}`}
          >
            <div className="min-w-0">
              <p className="font-semibold text-on-surface">{label}</p>
              <p className="break-words text-text-secondary">
                {a.block ? (ANSWER[a.block] ?? a.block) : 'Said yes'}
                {a.decidedAt &&
                  ` · ${a.source === 'CANDIDATE' ? 'answered in the app' : a.source === 'DESK' ? `recorded by the desk (${a.evidenceRef})` : 'sample evidence'}`}
              </p>
            </div>
            {canAsk && a.block && !['DECLINED', 'WITHDRAWN'].includes(a.block) && (
              <Button
                size="sm"
                variant="secondary"
                className="self-start"
                onClick={() => {
                  setRecord(kind)
                  setRef('')
                  setGranted('yes')
                }}
              >
                Record an answer
              </Button>
            )}
          </li>
        ))}
      </ul>
      {canAsk &&
        [e.shortlist, e.introduction].some(
          (a) => a.block && ['NOT_ASKED', 'EXPIRED', 'OLD_BRIEF'].includes(a.block),
        ) && (
          <Button
            className="mt-md"
            size="sm"
            variant="secondary"
            loading={busy === 'ask'}
            onClick={async () => {
              if (await call('ask', `${base}/permission`, { method: 'POST' })) router.refresh()
            }}
          >
            Ask them in the app
          </Button>
        )}
      {editable && (
        <>
          <div className="mt-lg flex flex-col gap-lg">
            <Field label="Why we picked them" counter={{ value: v.whyPicked.length, max: 300 }}>
              {(p) => (
                <Textarea
                  {...p}
                  value={v.whyPicked}
                  maxLength={300}
                  rows={2}
                  onChange={(ev) => setV({ ...v, whyPicked: ev.target.value })}
                />
              )}
            </Field>
            <fieldset>
              <legend className="text-label-md text-on-surface">Evidence for each must-have</legend>
              {mustHaves.map((m, i) => (
                <label key={m} className="mt-sm block text-body-sm text-text-secondary">
                  {m}
                  <Input
                    className="mt-xs"
                    maxLength={240}
                    value={v.evidence[i]}
                    onChange={(ev) =>
                      setV({ ...v, evidence: v.evidence.map((x, j) => (j === i ? ev.target.value : x)) })
                    }
                  />
                </label>
              ))}
            </fieldset>
            <div className="grid gap-lg sm:grid-cols-2">
              {list('strengths', 'Strong at', 'Strength')}
              {list('worthAsking', 'Questions to explore', 'Worth asking')}
            </div>
            <div className="grid gap-lg sm:grid-cols-[1fr_96px]">
              <Field
                label="Availability and notice"
                helper={
                  e.checked
                    ? `Last checked ${e.checked}. Saving counts as checked today.`
                    : 'Saving counts as checked today.'
                }
              >
                {(p) => (
                  <Input
                    {...p}
                    maxLength={160}
                    value={v.availability}
                    onChange={(ev) => setV({ ...v, availability: ev.target.value })}
                  />
                )}
              </Field>
              <Field label="Position">
                {(p) => (
                  <Select {...p} value={rank ?? e.rank} onChange={(ev) => setRank(Number(ev.target.value))}>
                    {Array.from({ length: Math.max(total, e.rank) }, (_, i) => (
                      <option key={i}>{i + 1}</option>
                    ))}
                  </Select>
                )}
              </Field>
            </div>
            {e.missing.length > 0 && (
              <p className="text-body-sm text-text-secondary">Still needs {e.missing.join(', ')}.</p>
            )}
            <div className="flex flex-wrap gap-sm">
              <Button
                loading={busy === 'save'}
                onClick={async () => {
                  const ok = await call('save', base, {
                    method: 'PATCH',
                    json: {
                      rank: rank ?? undefined,
                      whyPicked: v.whyPicked,
                      strengths: v.strengths.filter((x) => x.trim()),
                      worthAsking: v.worthAsking.filter((x) => x.trim()),
                      evidence: mustHaves.map((criterion, i) => ({ criterion, evidence: v.evidence[i] })),
                      availability: v.availability,
                    },
                  })
                  if (ok) {
                    setRank(null)
                    router.refresh()
                    toast.show(`${e.name} saved.`)
                  }
                }}
              >
                Save
              </Button>
              <Button
                variant="ghost"
                loading={busy === 'remove'}
                onClick={async () => {
                  if (await call('remove', base, { method: 'DELETE' })) router.refresh()
                }}
              >
                Remove
              </Button>
            </div>
          </div>
        </>
      )}
      {error && !record && (
        <p role="alert" className="mt-sm text-body-sm text-danger">
          {error}
        </p>
      )}
      <Sheet
        open={!!record}
        onOpenChange={(o) => !o && setRecord(null)}
        title="Record their answer"
        description={
          record === 'SHORTLIST'
            ? `Did ${e.name} agree that this company may see their pitch and screening summary for this role?`
            : `Did ${e.name} agree to share their name, contact details and résumé if the company wants an interview?`
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setRecord(null)}>
              Cancel
            </Button>
            <Button
              loading={busy === 'record'}
              onClick={async () => {
                const ok = await call('record', `${base}/permission`, {
                  method: 'PUT',
                  json: { kind: record, granted: granted === 'yes', evidenceRef: ref },
                })
                if (ok) {
                  setRecord(null)
                  router.refresh()
                }
              }}
            >
              Record answer
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-lg">
          <Field label="Their answer">
            {(p) => (
              <Select {...p} value={granted} onChange={(ev) => setGranted(ev.target.value)}>
                <option value="yes">Yes</option>
                <option value="no">No</option>
              </Select>
            )}
          </Field>
          <Field
            label="Where is it written down?"
            helper="For example: call note, 14 Dec, 16:20"
            error={error}
          >
            {(p) => <Input {...p} maxLength={200} value={ref} onChange={(ev) => setRef(ev.target.value)} />}
          </Field>
        </div>
      </Sheet>
    </Card>
  )
}
