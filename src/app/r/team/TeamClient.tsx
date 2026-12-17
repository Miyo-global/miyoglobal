'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox, Field, Input } from '@/components/ui/Field'
import { Card } from '@/components/ui/Misc'
import { Table, Td, Th, Tr } from '@/components/ui/Table'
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

export function TeamClient({
  canEdit,
  domain,
  me,
  members: initial,
}: {
  canEdit: boolean
  domain: string
  me: string
  members: M[]
}) {
  const [members, setMembers] = useState(initial)
  const [f, setF] = useState({ email: '', fullName: '', title: '' })
  const [err, setErr] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const toast = useToast()
  return (
    <div className="space-y-6">
      <Table label="Team members">
        <thead>
          <tr>
            <Th>Name</Th>
            <Th>Email</Th>
            <Th>Role</Th>
            <Th>Seat</Th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) => (
            <Tr key={m.id}>
              <Td className="font-semibold text-primary">
                {m.name}
                {m.userId === me && <span className="text-text-secondary"> (you)</span>}
                <span className="block text-body-sm font-normal text-text-secondary">{m.title}</span>
              </Td>
              <Td className="font-mono text-[13px]">{m.email}</Td>
              <Td>{ROLE[m.role]}</Td>
              <Td>
                {m.status === 'REQUESTED' ? (
                  canEdit ? (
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
                    'Asked to join'
                  )
                ) : m.status === 'INVITED' ? (
                  'Invited, not signed in yet'
                ) : (
                  <Checkbox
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
                )}
              </Td>
            </Tr>
          ))}
        </tbody>
      </Table>
      {canEdit && (
        <Card>
          <h2 className="text-title-md text-primary">Invite a colleague</h2>
          <p className="text-body-sm text-text-secondary">
            They sign in with their email at /login. Use an @{domain} address.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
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
                <Input {...p} value={f.fullName} onChange={(e) => setF({ ...f, fullName: e.target.value })} />
              )}
            </Field>
            <Field label="Job title">
              {(p) => (
                <Input {...p} value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
              )}
            </Field>
          </div>
          <Button
            className="mt-3"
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
      )}
    </div>
  )
}
