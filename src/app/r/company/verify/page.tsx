import { redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { recruiterContext } from '@/server/services/company'
import { currentCase } from '@/server/services/verification'
import { json } from '@/server/db'
import { fieldsFor } from '@/lib/verification-rules'
import { VerifyClient } from './VerifyClient'

export const metadata = { title: 'Verify your company' }

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ update?: string }> }) {
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const c = ctx.company
  const vc = await currentCase(c.id)
  const update = (await searchParams).update === '1'
  return (
    <VerifyClient
      company={{
        name: c.displayName,
        legalName: c.legalName,
        country: c.country,
        entityType: c.entityType,
        status: c.verificationStatus,
        tier: c.trustTier,
      }}
      fields={fieldsFor(c.country, c.entityType)}
      canSubmit={ctx.canAdminBilling}
      startAt={vc && !update ? 'C' : 'A'}
      existing={
        vc
          ? {
              id: vc.id,
              status: vc.status,
              score: vc.score,
              tier: vc.tierComputed,
              flags: json<string[]>(vc.redFlags, []),
              infoRequest: vc.infoRequest,
              adminNote: vc.adminNote,
              inputs: json<Record<string, string>>(vc.inputs, {}),
              checks: vc.checks.map((k) => ({
                kind: k.kind,
                result: k.result,
                points: k.points,
                detail: json<Record<string, unknown>>(k.detail, {}),
              })),
              documents: json<{ name: string }[]>(vc.documents, []).map((d) => d.name),
            }
          : null
      }
    />
  )
}
