import { notFound, redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { roleFormContext } from '@/server/services/role-form'
import { roleToInput } from '@/server/services/roles'
import { PageHeader, Banner } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { RoleForm, type RoleFormValue } from '@/components/recruiter/RoleForm'

export const metadata = { title: 'Edit role' }

export default async function EditRole({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const r = await db.role.findFirst({ where: { id, companyId: ctx.company.id }, include: { skills: true } })
  if (!r) notFound()
  const f = await roleFormContext(ctx, id)
  return (
    <div className="flex flex-col gap-lg">
      <PageHeader
        title={`Edit ${r.title}`}
        kicker={r.ref}
        actions={
          <LinkButton href={`/r/roles/${r.id}`} variant="ghost">
            Cancel
          </LinkButton>
        }
      />
      {r.adminPauseReason && (
        <Banner tone="danger">The MIYO desk paused this role: {r.adminPauseReason}</Banner>
      )}
      {r.status === 'OPEN' && (
        <Banner tone="info" title="This role is live">
          Saving updates candidate decks straight away. You see what each change does for candidates and your
          deck, and review everything before it is saved.
        </Banner>
      )}
      {r.status === 'PAUSED' && !r.adminPauseReason && (
        <Banner tone="warning" title="This role is paused">
          Candidates can&apos;t see it. Save your changes, then resume it from the role page.
        </Banner>
      )}
      <RoleForm {...f} roleId={r.id} status={r.status} initial={roleToInput(r) as unknown as RoleFormValue} />
    </div>
  )
}
