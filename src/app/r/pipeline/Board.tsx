'use client'

import Link from 'next/link'
import { useState } from 'react'
import { StageMenu } from '@/components/match/StageMenu'
import { Chip, StatusChip } from '@/components/ui/Chips'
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
  const counts = (
    <ul aria-label="People per stage" className="mb-lg flex flex-wrap gap-sm">
      {STAGES.map((st) => (
        <li key={st}>
          <Chip className={st === 'HIRED' ? 'bg-success-container text-on-success-container' : undefined}>
            {STAGE_LABEL[st]} <span className="tabular">{cards.filter((c) => c.stage === st).length}</span>
          </Chip>
        </li>
      ))}
    </ul>
  )
  if (view === 'list')
    return (
      <>
        {counts}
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
                  <Link href={`/r/matches/${c.id}`} className="font-semibold text-primary hover:underline">
                    {c.name}
                  </Link>
                </Td>
                <Td>{c.role}</Td>
                <Td>
                  <StatusChip
                    tone={c.stage === 'HIRED' ? 'success' : c.stage === 'OFFER' ? 'gold' : 'neutral'}
                  >
                    {STAGE_LABEL[c.stage as Stage]}
                  </StatusChip>
                </Td>
                <Td num>{c.fit}%</Td>
                <Td num>{c.days}</Td>
                <Td className="min-w-[180px]">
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
      </>
    )
  return (
    <>
      {counts}
      <div
        tabIndex={0}
        role="region"
        aria-label="Pipeline stages"
        className="relative grid auto-cols-[minmax(220px,1fr)] grid-flow-col gap-md overflow-x-auto pb-lg"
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
                'min-h-[160px] rounded-xl border border-outline bg-surface p-sm',
                over === s ? 'outline outline-2 outline-primary' : '',
              )}
            >
              <h2 className="mb-sm flex items-center justify-between gap-sm px-xs pt-xs font-heading text-title-md text-primary">
                {STAGE_LABEL[s]}
                <span className="tabular rounded-full bg-surface-card px-sm text-label-sm text-text-secondary">
                  {col.length}
                </span>
              </h2>
              <ul className="flex flex-col gap-sm">
                {col.map((c) => (
                  <li
                    key={c.id}
                    draggable={canMove && s !== 'HIRED'}
                    onDragStart={(e) => e.dataTransfer.setData('text/plain', c.id)}
                    className={cn(
                      'rounded-lg border bg-surface-card p-md',
                      canMove && s !== 'HIRED' && 'cursor-grab active:cursor-grabbing',
                      s === 'INTERVIEW_SCHEDULED' ? 'border-brand-gold' : 'border-outline',
                    )}
                    data-testid={`pipeline-card-${c.id}`}
                  >
                    <Link
                      href={`/r/matches/${c.id}`}
                      className="font-heading text-title-md text-primary hover:underline"
                    >
                      {c.name}
                    </Link>
                    <p className="text-body-sm text-text-secondary">{c.role}</p>
                    <p className="tabular mt-xs text-label-sm text-on-surface">
                      {c.fit}% fit · {c.days} {c.days === 1 ? 'day' : 'days'} in stage
                    </p>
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
                {!col.length && (
                  <li className="rounded-lg border border-dashed border-outline-strong px-md py-lg text-center text-label-sm text-text-secondary">
                    No one here
                  </li>
                )}
              </ul>
            </section>
          )
        })}
      </div>
    </>
  )
}
