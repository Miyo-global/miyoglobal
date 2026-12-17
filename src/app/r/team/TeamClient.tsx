'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox, Field, Input } from '@/components/ui/Field'
import { Card, Monogram, RowList, Section } from '@/components/ui/Misc'
import { StatusChip } from '@/components/ui/Chips'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

type M = {
  id: string
  userId: string
  name: string
  email: string
  title: string
  role: string
  seat: boolean
  status: string
}
const ROLE: Record<string, string> = { OWNER: 'Owner', ADMIN: 'Admin', HIRING_MANAGER: 'Hiring manager' }
const initials = (n: string) =>
  n
    .split(/\s+/)
    .map((w) => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

function Person({ m, me }: { m: M; me: string }) {
  return (
    <div className="flex min-w-0 flex-1 basis-[240px] items-center gap-md">
      <Monogram text={initials(m.name)} size={40} />
      <div className="min-w-0">
        <p className="text-label-lg text-primary">
          {m.name}
          {m.userId === me && <span className="font-normal text-text-secondary"> (you)</span>}
        </p>
        {m.title && <p className="text-body-sm text-text-secondary">{m.title}</p>}
        <p className="text-body-sm text-text-secondary [overflow-wrap:anywhere]">{m.email}</p>
      </div>
    </div>
  )
}

export function TeamClient({
  canEdit,
  domain,
  me,
  members: initial,
  summary,
}: {
  canEdit: boolean
  domain: string
  me: string
  members: M[]
  /** Optional slot rendered beside the lists, e.g. the seat summary. */
  summary?: React.ReactNode
}) {
  const [members, setMembers] = useState(initial)
  const [f, setF] = useState({ email: '', fullName: '', title: '' })
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  const requests = members.filter((m) => m.status === 'REQUESTED')
  const invited = members.filter((m) => m.status === 'INVITED')
  const active = members.filter((m) => !['REQUESTED', 'INVITED'].includes(m.status))

  return (
    <div className="grid gap-xl lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)]">
      <div className="flex min-w-0 flex-col gap-2xl">
        {requests.length > 0 && (
          <Section
            title={`Asking to join (${requests.length})`}
            description="These people have no access yet. Approve only colleagues you recognise."
          >
            <RowList label="Join requests">
              {requests.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-md px-lg py-md sm:px-xl">
                  <Person m={m} me={me} />
                  {canEdit ? (
                    <div className="flex flex-wrap gap-sm">
                      {(['APPROVE', 'DECLINE'] as const).map((d) => (
                        <Button
                          key={d}
                          size="sm"
                          variant={d === 'APPROVE' ? 'primary' : 'secondary'}
                          onClick={async () => {
                            const r = await api(`/api/team/${m.id}`, {
                              method: 'PATCH',
                              json: { decision: d },
                            })
                            if (r.error) return toast.show(r.error.message, { tone: 'error' })
                            setMembers((ms) =>
                              d === 'APPROVE'
                                ? ms.map((x) => (x.id === m.id ? { ...x, status: 'ACTIVE' } : x))
                                : ms.filter((x) => x.id !== m.id),
                            )
                            toast.show(d === 'APPROVE' ? `${m.name} joined.` : 'Request declined.')
                          }}
                        >
                          {d === 'APPROVE' ? 'Approve' : 'Decline'}
                        </Button>
                      ))}
                    </div>
                  ) : (
                    <StatusChip tone="warning">Asked to join</StatusChip>
                  )}
                </li>
              ))}
            </RowList>
          </Section>
        )}

        <Section
          title={`People with access (${active.length})`}
          description="A seat lets someone request matches and move candidates. Everyone here can see your roles."
        >
          <RowList label="Team members">
            {active.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center gap-md px-lg py-md sm:px-xl">
                <Person m={m} me={me} />
                <StatusChip tone={m.role === 'OWNER' ? 'gold' : 'neutral'}>{ROLE[m.role]}</StatusChip>
                <Checkbox
                  className="min-w-[130px]"
                  label={m.seat ? 'Has a seat' : 'No seat'}
                  checked={m.seat}
                  disabled={!canEdit || m.role === 'OWNER'}
                  onChange={async (e) => {
                    const v = e.target.checked
                    setMembers((ms) => ms.map((x) => (x.id === m.id ? { ...x, seat: v } : x)))
                    const r = await api(`/api/team/${m.id}`, { method: 'PATCH', json: { hasSeat: v } })
                    if (r.error) {
                      setMembers((ms) => ms.map((x) => (x.id === m.id ? { ...x, seat: !v } : x)))
                      return toast.show(r.error.message, { tone: 'error' })
                    }
                    toast.show(v ? `${m.name} has a seat.` : `${m.name}'s seat is free.`)
                  }}
                />
              </li>
            ))}
          </RowList>
        </Section>

        {invited.length > 0 && (
          <Section
            title={`Invitations (${invited.length})`}
            description="Invited people get access the first time they sign in."
          >
            <RowList label="Invitations">
              {invited.map((m) => (
                <li key={m.id} className="flex flex-wrap items-center gap-md px-lg py-md sm:px-xl">
                  <Person m={m} me={me} />
                  <StatusChip tone="info">Invited, not signed in yet</StatusChip>
                </li>
              ))}
            </RowList>
          </Section>
        )}
      </div>

      <aside className="flex min-w-0 flex-col gap-lg" aria-label="Seats and invitations">
        {summary}
        {canEdit ? (
          <Card>
            <h2 className="font-heading text-h3 text-primary">Invite a colleague</h2>
            <p className="mt-xs text-body-sm text-text-secondary">
              They sign in with their email at /login. Use an @{domain} address.
            </p>
            <div className="mt-lg flex flex-col gap-lg">
              <Field label="Work email" error={err}>
                {(p) => (
                  <Input
                    {...p}
                    type="email"
                    value={f.email}
                    onChange={(e) => setF({ ...f, email: e.target.value })}
                    placeholder={`name@${domain}`}
                  />
                )}
              </Field>
              <Field label="Full name">
                {(p) => (
                  <Input
                    {...p}
                    value={f.fullName}
                    onChange={(e) => setF({ ...f, fullName: e.target.value })}
                  />
                )}
              </Field>
              <Field label="Job title">
                {(p) => (
                  <Input {...p} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
                )}
              </Field>
            </div>
            <Button
              className="mt-lg"
              full
              loading={busy}
              onClick={async () => {
                setBusy(true)
                setErr(null)
                const r = await api('/api/team', { json: f })
                setBusy(false)
                if (r.error) return setErr(r.error.message)
                toast.show(`${f.email} can now sign in. Give them a seat to request matches.`)
                setTimeout(() => location.reload(), 800)
              }}
            >
              Send invite
            </Button>
          </Card>
        ) : (
          <Card>
            <p className="text-body-sm text-text-secondary">
              Only the company owner or an admin can invite people, approve requests and assign seats.
            </p>
          </Card>
        )}
      </aside>
    </div>
  )
}
