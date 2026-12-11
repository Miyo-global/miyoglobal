'use client'

import Link from 'next/link'
import { useState } from 'react'
import { StageMenu } from '@/components/match/StageMenu'
import { Table, Td, Th, Tr, TableEmpty } from '@/components/ui/Table'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { STAGES, STAGE_LABEL, type Stage } from '@/lib/types'

type C = {
  id: string
  name: string
  role: string
  stage: string
  fit: number
  days: number
  hadInterview: boolean
}

export function Board({
  cards: initial,
  view,
  canMove,
}: {
  cards: C[]
  view: 'board' | 'list'
  canMove: boolean
}) {
  const [cards, setCards] = useState(initial)
  const [over, setOver] = useState<string | null>(null)
  const toast = useToast()
  const drop = async (id: string, to: Stage) => {
    const c = cards.find((x) => x.id === id)
    if (!c || c.stage === to) return
    if (to === 'HIRED' || c.stage === 'HIRED')
      return toast.show('Use the Move to menu to mark someone as hired.', { tone: 'error' })
    setCards((cs) => cs.map((x) => (x.id === id ? { ...x, stage: to, days: 0 } : x)))
    const r = await api(`/api/matches/${id}/stage`, { json: { to } })
    if (r.error) {
      setCards((cs) => cs.map((x) => (x.id === id ? c : x)))
      toast.show(r.error.message, { tone: 'error' })
    } else toast.show(`${c.name} moved to ${STAGE_LABEL[to]}.`)
  }
  if (view === 'list')
    return (
      <Table label="Pipeline">
        <thead>
          <tr>
            <Th>Candidate</Th>
            <Th>Role</Th>
            <Th>Stage</Th>
            <Th num>Fit</Th>
            <Th num>Days in stage</Th>
            <Th>
              <span className="sr-only">Move</span>
            </Th>
          </tr>
        </thead>
        <tbody>
          {cards.map((c) => (
            <Tr key={c.id}>
              <Td>
                <Link href={`/r/matches/${c.id}`} className="text-primary underline">
                  {c.name}
                </Link>
              </Td>
              <Td>{c.role}</Td>
              <Td>{STAGE_LABEL[c.stage as Stage]}</Td>
              <Td num>{c.fit}</Td>
              <Td num>{c.days}</Td>
              <Td>
                {canMove && (
                  <StageMenu
                    matchId={c.id}
                    stage={c.stage}
                    name={c.name}
                    hadInterview={c.hadInterview}
                    compact
                  />
                )}
              </Td>
            </Tr>
          ))}
          {!cards.length && (
            <TableEmpty cols={6}>
              No one in the pipeline yet. Matches appear here when candidates accept.
            </TableEmpty>
          )}
        </tbody>
      </Table>
    )
  return (
    <div
      tabIndex={0}
      role="region"
      aria-label="Pipeline stages"
      className="relative grid auto-cols-[minmax(150px,1fr)] grid-flow-col gap-md overflow-x-auto pb-lg"
    >
      {STAGES.map((s) => {
        const col = cards.filter((c) => c.stage === s)
        return (
          <section
            key={s}
            data-testid={`stage-column-${s}`}
            aria-label={STAGE_LABEL[s]}
            onDragOver={(e) => {
              if (!canMove) return
              e.preventDefault()
              setOver(s)
            }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => {
              e.preventDefault()
              setOver(null)
              void drop(e.dataTransfer.getData('text/plain'), s)
            }}
            className={cn(
              'min-h-[96px] rounded-md bg-surface-container p-sm',
              over === s ? 'outline outline-2 outline-primary' : '',
            )}
          >
            <h2 className="mb-sm px-xs text-label-md font-semibold text-primary">
              {STAGE_LABEL[s]} ({col.length})
            </h2>
            <ul className="flex flex-col gap-sm">
              {col.map((c) => (
                <li
                  key={c.id}
                  draggable={canMove && s !== 'HIRED'}
                  onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)}
                  className={cn(
                    'cursor-grab rounded border bg-surface-card p-sm',
                    s === 'INTERVIEW_SCHEDULED' ? 'border-brand-gold' : 'border-outline',
                  )}
                  data-testid={`pipeline-card-${c.id}`}
                >
                  <Link
                    href={`/r/matches/${c.id}`}
                    className="text-label-md font-semibold text-primary hover:underline"
                  >
                    {c.name}
                  </Link>
                  <p className="font-mono text-mono-sm text-success">
                    {c.fit}% Fit · {c.days}d
                  </p>
                  <p className="text-body-sm text-text-secondary">{c.role}</p>
                  {canMove && s !== 'HIRED' && (
                    <div className="mt-sm">
                      <StageMenu
                        matchId={c.id}
                        stage={c.stage}
                        name={c.name}
                        hadInterview={c.hadInterview}
                        compact
                      />
                    </div>
                  )}
                </li>
              ))}
              {!col.length && <li className="sr-only">None</li>}
            </ul>
          </section>
        )
      })}
    </div>
  )
}
