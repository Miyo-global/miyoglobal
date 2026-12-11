import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { SettingsClient } from './SettingsClient'
import { readPrefs } from '@/lib/notify-prefs'

export const metadata = { title: 'Settings' }

export default async function Settings() {
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!p) redirect('/onboarding')
  const blocks = await db.blockedCompany.findMany({
    where: { candidateId: p.id },
    include: { company: true },
  })
  return (
    <SettingsClient
      autoReveal={p.autoReveal}
      prefs={readPrefs((await db.user.findUniqueOrThrow({ where: { id: u.id } })).notifyPrefs)}
      blocks={blocks.map((b) => ({ companyId: b.companyId, name: b.company.displayName }))}
    />
  )
}
