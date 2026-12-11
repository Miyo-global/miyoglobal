'use client'

import Link from 'next/link'
import { useState } from 'react'
import { Briefcase as Compass } from '@/components/icons'
import { RoleCard } from '@/components/domain/RoleCard'
import { Button } from '@/components/ui/Button'
import { Card, EmptyState } from '@/components/ui/Misc'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import type { RoleCardView } from '@/lib/views'

export function RoleDeckClient({ initial }: { initial: RoleCardView[] }) {
  const [cards, setCards] = useState(initial)
  const toast = useToast()
  const top = cards[0]
  const act = async (action: 'INTERESTED' | 'NOT_FOR_ME') => {
    if (!top) return
    setCards((c) => c.slice(1))
    const r = await api('/api/candidate/role-deck/swipe', { json: { roleId: top.roleId, action } })
    if (r.error) {
      setCards((c) => [top, ...c])
      return toast.show(r.error.message, { tone: 'error' })
    }
    toast.show(
      action === 'INTERESTED'
        ? `Marked Interested in ${top.title}. If ${top.company.name} requests you, the chat opens at once.`
        : `${top.title} removed from your deck.`,
    )
  }
  return (
    <div className="flex w-full flex-col gap-lg lg:mx-auto lg:max-w-[420px]">
      <div className="flex items-center justify-between">
        <h1 className="text-label-md text-text-secondary">
          Roles for you · <span className="font-mono">{cards.length}</span> left today
        </h1>
        <Link href="/c/roles/interested" className="text-body-sm text-primary underline">
          Interested
        </Link>
      </div>
      {top ? (
        <>
          <div className="relative">
            {cards.slice(1, 3).map((c, i) => (
              <div
                key={c.roleId}
                aria-hidden
                className="absolute inset-x-0 top-0 h-full rounded-xl border border-outline bg-surface-card shadow-1"
                style={{
                  transform: `translateY(${(i + 1) * 8}px) scale(${i === 0 ? 0.96 : 0.92})`,
                  zIndex: -1 - i,
                }}
              />
            ))}
            <RoleCard
              key={top.roleId}
              role={top}
              draggable
              onLeft={() => act('NOT_FOR_ME')}
              onRight={() => act('INTERESTED')}
            />
          </div>
          {top.responsibilities.length > 0 && (
            <details className="rounded-md border border-outline bg-surface-card p-4">
              <summary className="cursor-pointer text-body-md font-semibold text-on-surface">
                What the job involves
              </summary>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-body-sm text-on-surface">
                {[...top.responsibilities, ...top.mustHaves].map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </details>
          )}
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" size="lg" onClick={() => act('NOT_FOR_ME')}>
              Not for me
            </Button>
            <Button variant="primary" size="lg" onClick={() => act('INTERESTED')}>
              Interested
            </Button>
          </div>
        </>
      ) : (
        <Card>
          <EmptyState icon={Compass}>
            No new roles fit your profile today. Adding a verified skill or opening up to more cities widens
            this.
          </EmptyState>
        </Card>
      )}
    </div>
  )
}
