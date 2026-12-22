'use client'

import { useEffect, useState } from 'react'
import { PageTop } from '@/components/candidate/PageTop'
import { RoleCard } from '@/components/domain/RoleCard'
import { Briefcase } from '@/components/icons'
import { Button } from '@/components/ui/Button'
import { EmptyState } from '@/components/ui/Misc'
import type { RoleFitYou } from '@/lib/role-fit'
import type { RoleCardView } from '@/lib/views'
import { RoleDetails, RoleFit } from './RoleFit'

/** Read-only look at the deck before a pitch is live. Nothing here records a choice. */
export function RolePreviewClient({
  roles,
  you,
  children,
}: {
  roles: RoleCardView[]
  you: RoleFitYou
  children: React.ReactNode
}) {
  const [i, setI] = useState(0)
  const role = roles[i]
  const go = (to: number) => {
    if (to < 0 || to >= roles.length) return
    setI(to)
    window.scrollTo({ top: 0 })
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return
      if ((e.target as HTMLElement | null)?.closest('input,textarea,select,[role=dialog]')) return
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return
      e.preventDefault()
      go(e.key === 'ArrowLeft' ? i - 1 : i + 1)
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  })

  return (
    <div className="flex w-full flex-col gap-lg">
      <PageTop title="Roles for you">
        {role ? (
          <span className="tabular">
            Preview, role {i + 1} of {roles.length}
          </span>
        ) : (
          'No roles today'
        )}
      </PageTop>
      {children}
      {role ? (
        <div className="mx-auto flex w-full max-w-[520px] flex-col gap-md">
          <RoleCard role={{ ...role, fit: undefined }} className="max-w-none" />
          <div className="grid grid-cols-2 gap-sm">
            <Button variant="secondary" size="lg" aria-disabled={i === 0} onClick={() => go(i - 1)}>
              Previous
            </Button>
            <Button
              variant="secondary"
              size="lg"
              aria-disabled={i === roles.length - 1}
              onClick={() => go(i + 1)}
            >
              Next
            </Button>
          </div>
          <RoleFit role={role} you={you} />
          <RoleDetails role={role} />
          <p role="status" className="sr-only">
            Role {i + 1} of {roles.length}: {role.title} at {role.company.name}
          </p>
        </div>
      ) : (
        <EmptyState icon={Briefcase}>
          No open roles match your country and where you&apos;re open to work today.
        </EmptyState>
      )}
    </div>
  )
}
