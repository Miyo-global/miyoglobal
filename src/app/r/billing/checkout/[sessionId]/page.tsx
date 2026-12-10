import { notFound, redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db, json } from '@/server/db'
import { recruiterContext } from '@/server/services/company'
import { loadCheckout } from '@/server/services/billing'
import { CheckoutClient } from './CheckoutClient'

export const metadata = { title: 'Checkout' }

export default async function Checkout({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const s = await db.checkoutSession.findFirst({ where: { id: sessionId, companyId: ctx.company.id } })
  if (!s) notFound()
  const live = await loadCheckout(ctx, sessionId)
  return (
    <CheckoutClient
      id={s.id}
      status={live.status}
      currency={s.currency as 'INR' | 'AED'}
      lines={json<{ description: string; amountMinor: number; tax?: boolean }[]>(s.lines, [])}
      amount={s.amountMinor}
      tax={s.taxMinor}
      total={s.totalMinor}
      expiresAt={s.expiresAt.toISOString()}
      returnTo={s.returnTo}
      company={ctx.company.displayName}
    />
  )
}
