import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { buildRoleDeck } from '@/server/services/matching'
import { LinkButton } from '@/components/ui/Button'
import { Banner } from '@/components/ui/Misc'
import { RoleDeckClient } from './RoleDeckClient'
import { RolePreviewClient } from './RolePreviewClient'
import { PageTop } from '@/components/candidate/PageTop'

export const metadata = { title: 'Roles for you' }

export default async function RolesForYou() {
  const u = await pageUser('CANDIDATE')
  const p = await db.candidateProfile.findUnique({ where: { userId: u.id } })
  if (!p) redirect('/onboarding')
  if (u.onboardingStep !== 'DONE') {
    return (
      <div className="flex flex-col gap-lg">
        <PageTop title="Roles for you" />
        <Banner tone="info" title="Finish your profile first">
          <p>Then you can look through the open roles that fit it.</p>
          <LinkButton href="/onboarding" className="mt-md">
            Finish profile
          </LinkButton>
        </Banner>
      </div>
    )
  }
  const you = { city: p.city, workModes: p.workModes as string[], noticeDays: p.noticePeriodDays }
  const roles = await buildRoleDeck(p.id)
  if (p.visibility === 'PUBLISHED')
    return <RoleDeckClient initial={roles} you={you} shareByDefault={p.autoReveal} />
  const pitch = await db.pitch.findFirst({ where: { candidateId: p.id }, orderBy: { version: 'desc' } })
  const unseen = "This is a preview. Companies can't see you yet."
  const state =
    p.visibility === 'PAUSED'
      ? {
          title: 'Your profile is paused, so you are not in company decks.',
          text: 'You can look through roles here. To mark any of them Interested, resume your profile first.',
          href: '/c/profile',
          action: 'Go to my profile',
        }
      : pitch?.status === 'SUBMITTED'
        ? {
            title: unseen,
            text: 'Your pitch is with the MIYO desk for review. You can mark roles Interested once it is approved and you publish it.',
            href: '/c/home',
            action: 'Check my pitch status',
          }
        : pitch?.status === 'APPROVED'
          ? {
              title: unseen,
              text: 'Your pitch is approved. Publish it from Home and you can mark roles Interested.',
              href: '/c/home',
              action: 'Publish from Home',
            }
          : {
              title: unseen,
              text: 'Marking a role Interested needs a published pitch: 60 seconds, reviewed by the MIYO desk before it goes live.',
              href: '/c/pitch',
              action: 'Record my pitch',
            }
  return (
    <RolePreviewClient roles={roles} you={you}>
      <Banner tone="info" title={state.title}>
        <p>{state.text}</p>
        <LinkButton href={state.href} variant="secondary" className="mt-md">
          {state.action}
        </LinkButton>
      </Banner>
    </RolePreviewClient>
  )
}
