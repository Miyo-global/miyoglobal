import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { buildRoleDeck } from '@/server/services/matching'
import { Banner } from '@/components/ui/Misc'
import { RoleDeckClient } from './RoleDeckClient'
import { PageTop } from '@/components/candidate/PageTop'

export const metadata = { title: 'Roles for you' }

export default async function RolesForYou() {
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!p) redirect('/onboarding')
  if (p.visibility !== 'PUBLISHED') {
    return (
      <div className="flex flex-col gap-lg">
        <PageTop title="Roles for you" />
        <Banner tone="info">
          Roles appear here once your pitch is published
          {p.visibility === 'PAUSED' ? ' and your profile is live again' : ''}.
        </Banner>
      </div>
    )
  }
  return <RoleDeckClient initial={await buildRoleDeck(p.id)} shareByDefault={p.autoReveal} />
}
