import { notFound, redirect } from 'next/navigation'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { getSetting } from '@/server/settings'
import { recruiterContext, ownerOf } from '@/server/services/company'
import {
  buildDeck,
  DEFAULT_FILTERS,
  deckCardFor,
  payRangeFor,
  ROLE_INCLUDE,
} from '@/server/services/matching'
import { CANDIDATE_INCLUDE } from '@/server/serializers/candidate'
import { inrPerAed } from '@/server/settings'
import { planFor, requestsThisMonth, unlockBalance } from '@/server/services/ledger'
import { taxFor } from '@/lib/billing-math'
import { formatDate } from '@/lib/dates'
import { formatMoney } from '@/lib/money'
import { DeckClient } from './DeckClient'

export const metadata = { title: 'Deck' }

export default async function DeckPage({
  params,
  searchParams,
}: {
  params: Promise<{ roleId: string }>
  searchParams: Promise<{ confirm?: string }>
}) {
  const { roleId } = await params
  const sp = await searchParams
  const u = await pageUser('RECRUITER')
  const ctx = await recruiterContext(u.id)
  if (!ctx) redirect('/onboarding')
  const role = await db.role.findFirst({ where: { id: roleId, companyId: ctx.company.id } })
  if (!role) notFound()
  const t = await now()
  const deck = await buildDeck(ctx, roleId, DEFAULT_FILTERS)
  if (sp.confirm && !deck.cards.some((c) => c.candidateId === sp.confirm)) {
    const c = await db.candidateProfile.findUnique({ where: { id: sp.confirm }, include: CANDIDATE_INCLUDE })
    const taken = await db.match.findUnique({
      where: { roleId_candidateId: { roleId, candidateId: sp.confirm } },
    })
    const blocked = await db.blockedCompany.findFirst({
      where: { candidateId: sp.confirm, companyId: ctx.company.id },
    })
    const full = await db.role.findUniqueOrThrow({ where: { id: roleId }, include: ROLE_INCLUDE })
    if (c && !taken && !blocked && c.visibility === 'PUBLISHED') {
      const said = await db.swipe.findFirst({
        where: { side: 'CANDIDATE', roleId, candidateId: c.id, action: 'INTERESTED' },
      })
      deck.cards.unshift(await deckCardFor(c, full, t, await inrPerAed(), !!said, !!said?.shareConsentAt))
    }
  }
  const unlocks = await unlockBalance(ctx.company.id)
  const plan = await planFor(ctx.company.id)
  const owner = await ownerOf(ctx.company.id)
  const cur = ctx.company.billingCurrency as 'INR' | 'AED'
  const unit = Number(await getSetting(cur === 'INR' ? 'extra_unlock_inr' : 'extra_unlock_aed'))
  const withTax = (q: number) => unit * q + taxFor(cur, ctx.company.taxId, unit * q).total
  const taxWord = cur === 'INR' ? 'GST' : 'VAT'
  const month = t.toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' })
  const nextPlan =
    plan.code === 'FREE'
      ? 'move to Growth for 50 a month'
      : plan.code === 'GROWTH'
        ? 'move to Team for 250 a month'
        : 'talk to us about Enterprise'
  const planWord =
    plan.code === 'FREE' ? `${plan.unlocksPerMonth} free` : `${plan.unlocksPerMonth} ${plan.name}`
  const dayStart = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()))
  const [viewed, shortlisted, requested, shortlistedAll] = await Promise.all([
    db.event
      .findMany({
        where: { name: 'deck_card_viewed', companyId: ctx.company.id, createdAt: { gte: dayStart } },
        select: { props: true },
      })
      .then((rows) => rows.filter((r) => (r.props as { roleId?: string })?.roleId === roleId).length),
    db.swipe.count({ where: { side: 'COMPANY', roleId, action: 'SHORTLIST', updatedAt: { gte: dayStart } } }),
    db.match.count({ where: { roleId, requestedAt: { gte: dayStart } } }),
    db.swipe.count({ where: { side: 'COMPANY', roleId, action: 'SHORTLIST' } }),
  ])
  let block: string | null = null
  if (role.status !== 'OPEN') block = 'Preview: publish this role and verify your company to request matches.'
  else if (ctx.company.verificationStatus !== 'VERIFIED') block = 'Verify your company to request matches.'
  else if (!ctx.hasSeat)
    block = `Ask ${owner?.user.fullName ?? 'the company owner'} for a seat to request matches.`
  else if (ctx.company.trustTier === 'BASIC' && (await requestsThisMonth(ctx.company.id)) >= 2)
    block = 'Basic companies can send 2 requests a month. Complete verification to send more.'
  return (
    <DeckClient
      role={{
        id: role.id,
        title: role.title,
        ref: role.ref,
        status: role.status,
        summary: role.summary,
        payRange: payRangeFor(role),
        city: role.city,
      }}
      initial={{ cards: deck.cards, hiddenByFilters: deck.hiddenByFilters, cities: deck.cities }}
      unlocks={unlocks}
      block={block}
      companyName={ctx.company.displayName}
      verified={ctx.company.verificationStatus === 'VERIFIED'}
      watermark={`Viewed by ${ctx.company.displayName} · ${formatDate(t, ctx.company.country === 'AE' ? { tz: 'Asia/Dubai', label: 'GST' } : undefined)}`}
      confirmId={sp.confirm ?? null}
      zone={ctx.company.country === 'AE' ? 'AE' : 'IN'}
      paywall={{
        text: `You've used all ${planWord} unlocks for ${month}. Buy one for ${formatMoney(unit, cur)} or ${nextPlan}.`,
        one: `Buy 1 unlock · ${formatMoney(withTax(1), cur)} incl. ${taxWord}`,
        five: `Buy 5 unlocks · ${formatMoney(withTax(5), cur)} incl. ${taxWord}`,
        canBuy: ctx.canAdminBilling,
      }}
      today={{ viewed, shortlisted, requested }}
      canShare={!!ctx.features.shareLinks}
      shortlisted={shortlistedAll}
    />
  )
}
