import { db, json } from '../db'
import { now } from '../clock'
import { currentWorkspace } from '../workspace'
import { reliabilityFrom } from '@/lib/reliability'

const DAY = 864e5

function dayKey(d: Date) {
  return d.toISOString().slice(0, 10)
}

function weekKey(d: Date) {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7))
  return dayKey(x)
}

function median(xs: number[]) {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

async function eventCounts(names: string[], since: Date, extra: { companyId?: string } = {}) {
  const rows = await db.event.findMany({
    where: { name: { in: names }, createdAt: { gte: since }, ...extra },
    select: { name: true, createdAt: true, props: true },
  })
  return rows
}

export async function adminOverview() {
  const t = await now()
  const d7 = new Date(t.getTime() - 7 * DAY)
  const d14 = new Date(t.getTime() - 14 * DAY)
  const d30 = new Date(t.getTime() - 30 * DAY)
  const monthStart = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), 1))
  const [
    published,
    publishedPrev,
    verified,
    openRoles,
    req7,
    req14,
    responded7,
    accepted7,
    hires30,
    revenue,
  ] = await Promise.all([
    db.candidateProfile.count({ where: { visibility: 'PUBLISHED' } }),
    db.candidateProfile.count({ where: { visibility: 'PUBLISHED', publishedAt: { lt: d7 } } }),
    db.company.count({ where: { verificationStatus: 'VERIFIED' } }),
    db.role.count({ where: { status: 'OPEN' } }),
    db.match.count({ where: { requestedAt: { gte: d7 }, source: 'DECK' } }),
    db.match.count({ where: { requestedAt: { gte: d14, lt: d7 }, source: 'DECK' } }),
    db.match.findMany({
      where: { source: 'DECK', OR: [{ acceptedAt: { gte: d7 } }, { declinedAt: { gte: d7 } }] },
    }),
    db.match.count({ where: { source: 'DECK', acceptedAt: { gte: d7 } } }),
    db.match.count({ where: { status: 'HIRED', updatedAt: { gte: d30 } } }),
    db.payment.groupBy({
      by: ['currency'],
      where: { status: 'SUCCEEDED', paidAt: { gte: monthStart } },
      _sum: { totalMinor: true },
    }),
  ])
  const expired7 = await db.match.count({
    where: {
      source: 'DECK',
      status: 'EXPIRED',
      expiredReason: 'CANDIDATE_NO_RESPONSE',
      respondBy: { gte: d7 },
    },
  })
  const denominator = responded7.length + expired7
  const acceptance = denominator ? Math.round((100 * accepted7) / denominator) : null
  const responseHours = median(
    responded7.map((m) => ((m.acceptedAt ?? m.declinedAt)!.getTime() - m.requestedAt.getTime()) / 36e5),
  )
  const rev = Object.fromEntries(revenue.map((r) => [r.currency, r._sum.totalMinor ?? 0])) as Record<
    string,
    number
  >
  return {
    kpis: {
      published,
      publishedDelta: published - publishedPrev,
      verified,
      openRoles,
      req7,
      reqDelta: req7 - req14,
      acceptance,
      responseHours,
      hires30,
      revenueInr: rev.INR ?? 0,
      revenueAed: rev.AED ?? 0,
    },
  }
}

/** How long the desk gives itself, per queue. */
const CLEAR_WITHIN_HOURS: Record<string, number> = {
  pitches: 24,
  verification: 24,
  assessments: 48,
  reports: 24,
  payments: 48,
  certificates: 72,
  emails: 24,
  privacy: 24 * 7,
  joins: 48,
}

export async function queueTiles() {
  const t = await now()
  const oldest = async <T extends { createdAt?: Date; submittedAt?: Date | null }>(rows: T[]) => {
    const ds = rows.map((r) => (r.submittedAt ?? r.createdAt)!.getTime())
    return ds.length ? t.getTime() - Math.min(...ds) : null
  }
  const [pitches, cases, assessments, select, reports, payments, certs] = await Promise.all([
    db.pitch.findMany({ where: { status: 'SUBMITTED' } }),
    db.verificationCase.findMany({ where: { status: { in: ['MANUAL_REVIEW', 'INFO_REQUESTED'] } } }),
    db.assessment.findMany({ where: { status: { in: ['FLAGGED', 'HUMAN_REVIEW'] } } }),
    db.selectRequest.findMany({
      where: {
        status: { in: ['SUBMITTED', 'IN_PROGRESS'] },
        dueAt: { lte: new Date(t.getTime() + 2 * DAY) },
      },
    }),
    db.report.findMany({ where: { status: 'OPEN' } }),
    // Verified workspace: approved orders waiting for an invoice or a bank receipt. Sample: test transfers.
    (await currentWorkspace()) === 'LIVE'
      ? db.selectRequest.findMany({
          where: { status: 'AWAITING_PAYMENT', approvedAt: { not: null } },
          select: { createdAt: true },
        })
      : db.payment.findMany({ where: { status: 'PENDING' }, select: { createdAt: true } }),
    db.certificate.findMany({ where: { status: 'PENDING' } }),
  ])
  const live = (await currentWorkspace()) === 'LIVE'
  const [emails, privacy, joins] = live
    ? await Promise.all([
        db.emailDelivery.findMany({ where: { status: 'FAILED' } }),
        db.dataRequest.findMany({ where: { status: 'RECEIVED' } }),
        db.companyMember.findMany({ where: { status: 'REQUESTED' } }),
      ])
    : [[], [], []]
  const claimed = await db.user.findMany({
    where: { id: { in: select.map((r) => r.assignedAdminId).filter((x): x is string => !!x) } },
    select: { fullName: true },
  })
  const tiles = [
    {
      key: 'pitches',
      label: 'Pitches to review',
      href: '/admin/pitches',
      n: pitches.length,
      age: await oldest(pitches),
    },
    {
      key: 'verification',
      label: 'Verifications',
      href: '/admin/verification',
      n: cases.length,
      age: await oldest(cases),
    },
    {
      key: 'assessments',
      label: 'Flagged assessments',
      href: '/admin/assessments',
      n: assessments.length,
      age: await oldest(assessments),
    },
    {
      key: 'select',
      label: 'Select due in 48 h',
      href: '/admin/select',
      n: select.length,
      age: await oldest(select),
    },
    {
      key: 'reports',
      label: 'Open reports',
      href: '/admin/reports',
      n: reports.length,
      age: await oldest(reports),
    },
    {
      key: 'payments',
      label: live ? 'Orders waiting for payment' : 'Pending bank transfers',
      href: live ? '/admin/payments' : '/admin/payments?status=PENDING',
      n: payments.length,
      age: await oldest(payments),
    },
    ...(live
      ? [
          {
            key: 'emails',
            label: 'Failed emails',
            href: '/admin/emails',
            n: emails.length,
            age: await oldest(emails),
          },
          {
            key: 'privacy',
            label: 'Privacy requests',
            href: '/admin/privacy',
            n: privacy.length,
            age: await oldest(privacy),
          },
          {
            key: 'joins',
            label: 'Join requests',
            href: '/admin/companies',
            n: joins.length,
            age: await oldest(joins),
          },
        ]
      : []),
    {
      key: 'certificates',
      label: 'Certificates to check',
      href: '/admin/certificates',
      n: certs.length,
      age: await oldest(certs),
    },
  ]
  const selectDue = select.map((r) => r.dueAt?.getTime()).filter((x): x is number => !!x)
  return tiles.map((q) => ({
    ...q,
    owner:
      q.key === 'select' && claimed.length
        ? claimed.map((u) => u.fullName).join(', ')
        : 'Whoever is on the desk',
    // Select orders carry their own date. The rest are measured from the oldest item waiting.
    dueAt:
      q.key === 'select'
        ? selectDue.length
          ? new Date(Math.min(...selectDue))
          : null
        : q.age === null
          ? null
          : new Date(t.getTime() - q.age + CLEAR_WITHIN_HOURS[q.key] * 36e5),
  }))
}

export async function adminCharts(rangeDays: number) {
  const t = await now()
  const since = new Date(t.getTime() - rangeDays * DAY)
  const events = await eventCounts(
    [
      'match_requested',
      'match_accepted',
      'match_responded',
      'deck_card_viewed',
      'interview_confirmed',
      'hire_recorded',
      'verification_submitted',
      'verification_auto_passed',
      'verification_manual_review',
    ],
    since,
  )
  const days: string[] = []
  for (let d = new Date(since); d <= t; d = new Date(d.getTime() + DAY)) days.push(dayKey(d))
  const byDay = (name: string, pred: (p: Record<string, unknown>) => boolean = () => true) => {
    const m = new Map<string, number>()
    for (const e of events)
      if (e.name === name && pred(json(e.props, {})))
        m.set(dayKey(e.createdAt), (m.get(dayKey(e.createdAt)) ?? 0) + 1)
    return m
  }
  const req = byDay('match_requested')
  const acc = byDay('match_accepted')
  const acc2 = byDay('match_responded', (p) => p.decision === 'ACCEPT')
  const requests = days.map((d) => ({
    day: d.slice(5),
    requested: req.get(d) ?? 0,
    accepted: (acc.get(d) ?? 0) + (acc2.get(d) ?? 0),
  }))
  const count = (n: string, pred?: (p: Record<string, unknown>) => boolean) =>
    events.filter((e) => e.name === n && (!pred || pred(json(e.props, {})))).length
  const funnel = [
    { step: 'Cards viewed', n: count('deck_card_viewed') },
    { step: 'Requests', n: count('match_requested') },
    {
      step: 'Accepted',
      n: count('match_accepted') + count('match_responded', (p) => p.decision === 'ACCEPT'),
    },
    { step: 'Interviews', n: count('interview_confirmed') },
    { step: 'Hires', n: count('hire_recorded') },
  ]
  const pitches = await db.pitch.findMany({ where: { submittedAt: { gte: since } } })
  const pitchWeeks = new Map<
    string,
    { week: string; submitted: number; approved: number; changes: number; rejected: number }
  >()
  for (const p of pitches) {
    const k = weekKey(p.submittedAt!)
    const w = pitchWeeks.get(k) ?? { week: k.slice(5), submitted: 0, approved: 0, changes: 0, rejected: 0 }
    if (p.status === 'SUBMITTED' || p.status === 'DRAFT') w.submitted++
    else if (['APPROVED', 'PUBLISHED', 'ARCHIVED'].includes(p.status)) w.approved++
    else if (p.status === 'CHANGES_REQUESTED') w.changes++
    else if (p.status === 'REJECTED') w.rejected++
    pitchWeeks.set(k, w)
  }
  const ver = events
    .filter((e) => e.name === 'verification_submitted')
    .map((e) => json<{ autoPassed?: boolean; hoursInQueue?: number; flags?: string[] }>(e.props, {}))
  const cases = await db.verificationCase.findMany({ where: { submittedAt: { gte: since } } })
  const auto =
    ver.filter((v) => v.autoPassed === true).length + cases.filter((c) => c.status === 'AUTO_PASSED').length
  const manual =
    ver.filter((v) => v.autoPassed === false).length +
    cases.filter((c) => ['MANUAL_REVIEW', 'APPROVED', 'REJECTED', 'INFO_REQUESTED'].includes(c.status)).length
  const decided = cases
    .filter((c) => c.decidedAt)
    .map((c) => (c.decidedAt!.getTime() - c.submittedAt.getTime()) / 36e5)
  const queueHours = median([...decided, ...ver.map((v) => v.hoursInQueue ?? 0).filter((x) => x > 0)])
  const verification = [
    { kind: 'Auto-passed', n: auto },
    { kind: 'Manual review', n: manual },
  ]
  const pays = await db.payment.findMany({
    where: { status: { in: ['SUCCEEDED', 'REFUNDED'] }, paidAt: { gte: new Date(t.getTime() - 365 * DAY) } },
  })
  const months = new Map<string, { month: string; INR: number; AED: number }>()
  for (const p of pays) {
    const k = p.paidAt!.toISOString().slice(0, 7)
    const m = months.get(k) ?? { month: k, INR: 0, AED: 0 }
    m[p.currency as 'INR' | 'AED'] += p.status === 'REFUNDED' ? 0 : p.totalMinor / 100
    months.set(k, m)
  }
  const revenue = [...months.values()].sort((a, b) => a.month.localeCompare(b.month))
  const plans = await db.plan.findMany({ where: { unlocksPerMonth: { gt: 0 } } })
  const subs = await db.subscription.findMany({ include: { plan: true } })
  const period = t.toISOString().slice(0, 7)
  const usage = await Promise.all(
    plans.map(async (p) => {
      const cos = subs.filter((s) => s.planId === p.id).map((s) => s.companyId)
      const used = cos.length
        ? await db.unlockLedger.count({
            where: { companyId: { in: cos }, reason: 'MATCH_REQUEST', periodKey: period },
          })
        : 0
      return {
        plan: p.name,
        used: cos.length ? Math.round((used / cos.length) * 10) / 10 : 0,
        allowance: p.unlocksPerMonth,
      }
    }),
  )
  const companies = await db.company.findMany({ select: { reliabilityScore: true } })
  const buckets = [
    { bucket: '0–49', n: 0 },
    { bucket: '50–69', n: 0 },
    { bucket: '70–89', n: 0 },
    { bucket: '90–100', n: 0 },
    { bucket: 'New', n: 0 },
  ]
  for (const c of companies) {
    const r = c.reliabilityScore
    if (r === null) buckets[4].n++
    else if (r < 50) buckets[0].n++
    else if (r < 70) buckets[1].n++
    else if (r < 90) buckets[2].n++
    else buckets[3].n++
  }
  const synthetic =
    (await db.event.count({ where: { createdAt: { gte: since } } })) > 0 &&
    (await db.event
      .findFirst({
        where: { createdAt: { gte: since } },
        select: { props: true },
        orderBy: { createdAt: 'asc' },
      })
      .then((e) => !!json<{ synthetic?: boolean }>(e?.props, {}).synthetic))
  return {
    requests,
    funnel,
    pitches: [...pitchWeeks.values()].sort((a, b) => a.week.localeCompare(b.week)),
    verification,
    queueHours,
    revenue,
    usage,
    reliability: buckets,
    synthetic,
    empty: events.length === 0,
  }
}

export async function companyAnalytics(companyId: string, roleId: string | null) {
  const t = await now()
  const since = new Date(t.getTime() - 30 * DAY)
  const roleFilter = roleId ? { roleId } : {}
  const ev = await db.event.findMany({
    where: { companyId, name: 'deck_card_viewed', createdAt: { gte: since } },
    select: { props: true },
  })
  const viewed = ev.filter((e) => !roleId || json<{ roleId?: string }>(e.props, {}).roleId === roleId).length
  const shortlisted = await db.swipe.count({
    where: {
      side: 'COMPANY',
      action: 'SHORTLIST',
      role: { companyId },
      updatedAt: { gte: since },
      ...roleFilter,
    },
  })
  const matches = await db.match.findMany({
    where: { companyId, requestedAt: { gte: since }, ...roleFilter },
    include: { interviews: true },
  })
  const deck = matches.filter((m) => m.source === 'DECK')
  const accepted = matches.filter((m) => m.acceptedAt)
  const interviewed = matches.filter((m) =>
    m.interviews.some((i) => ['CONFIRMED', 'DONE'].includes(i.status)),
  )
  const hired = matches.filter((m) => m.status === 'HIRED')
  const responded = deck.filter((m) => m.acceptedAt || m.declinedAt)
  const funnel = [
    { step: 'Cards viewed', n: viewed },
    { step: 'Shortlisted', n: shortlisted },
    { step: 'Requested', n: deck.length },
    { step: 'Accepted', n: accepted.length },
    { step: 'Interview', n: interviewed.length },
    { step: 'Hired', n: hired.length },
  ]
  const weeks: { week: string; reliability: number | null; unlocks: number }[] = []
  const spends = await db.unlockLedger.findMany({
    where: { companyId, reason: 'MATCH_REQUEST', createdAt: { gte: new Date(t.getTime() - 56 * DAY) } },
  })
  const all = await db.match.findMany({ where: { companyId, acceptedAt: { not: null } } })
  for (let i = 7; i >= 0; i--) {
    const end = new Date(t.getTime() - i * 7 * DAY)
    const start = new Date(end.getTime() - 7 * DAY)
    const window = all.filter(
      (m) => m.acceptedAt! <= end && m.acceptedAt! >= new Date(end.getTime() - 90 * DAY),
    )
    weeks.push({
      week: dayKey(start).slice(5),
      reliability: reliabilityFrom(window),
      unlocks: spends.filter((s) => s.createdAt >= start && s.createdAt < end).length,
    })
  }
  return {
    funnel,
    acceptanceRate: responded.length
      ? Math.round((100 * accepted.filter((m) => m.source === 'DECK').length) / responded.length)
      : null,
    medianResponseHours: median(
      responded.map((m) => ((m.acceptedAt ?? m.declinedAt)!.getTime() - m.requestedAt.getTime()) / 36e5),
    ),
    medianFirstReplyHours: median(
      accepted
        .filter((m) => m.companyFirstReplyAt)
        .map((m) => (m.companyFirstReplyAt!.getTime() - m.acceptedAt!.getTime()) / 36e5),
    ),
    weeks,
    empty: viewed + deck.length === 0,
  }
}
