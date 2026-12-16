import { existsSync } from 'node:fs'
import { copyFile, mkdir, readFile } from 'node:fs/promises'
import path from 'node:path'
import type { Prisma, PrismaClient } from '@prisma/client'
import { SAMPLE_PEOPLE, fixtureMediaKey } from '@/lib/sample-people'
import { INTRODUCTION_FIELDS, SHORTLIST_FIELDS, selectTerms, type PermissionKind } from '@/lib/select-terms'
import { invoiceNumber, taxFor } from '@/lib/billing-math'
import { monthKey } from '@/lib/dates'
import type { Currency } from '@/lib/types'
import { STORAGE_KIND, STORAGE_ROOT, contentTypeFor } from '../adapters/storage'
import { signWebhook } from '../adapters/ats'

/**
 * Additive sample data. Used by a fresh seed and by scripts/fixture-update.ts on a database that already
 * has testers' changes in it. Every step looks for its own stable key first, only touches rows that belong
 * to a seeded person, and leaves anything a tester changed alone. Running it twice changes nothing.
 */
export const FIXTURE_VERSION = '2026-12-select-1'

const H = 3600_000
const D = 24 * H

export type FixtureReport = { created: string[]; updated: string[]; skipped: string[]; undo: string[] }

const S1_EVIDENCE: Record<string, { evidence: string[]; availability: string }> = {
  'cand-imran': {
    evidence: [
      'Eight years in warehouse operations, the last four at Jebel Ali.',
      'Runs a 120-person night shift today.',
      'Described his weekly incident review and two changes it led to.',
    ],
    availability: 'Can start 30 days after an offer. Free Mon to Wed mornings.',
  },
  'cand-faisal': {
    evidence: [
      'Five years in fleet and warehouse coordination.',
      'Runs the 85-truck dispatch shift, with three leads reporting to him.',
      'Keeps driver-hours checks and has had no lapse in two years.',
    ],
    availability: 'Can start 15 days after an offer. Free any weekday after 16:00.',
  },
  'cand-joseph': {
    evidence: [
      'Six years on the floor at an FMCG warehouse in Dubai.',
      'Leads a 35-person day shift.',
      'Runs a safety check at the start of every shift.',
    ],
    availability: 'Can start 30 days after an offer. Free Sat and Sun.',
  },
  'cand-ravi': {
    evidence: [
      'Nine years supervising bonded warehouses in Kerala.',
      'Team of 40 across two sheds.',
      'Clean customs audits three years running.',
    ],
    availability: 'Can start 60 days after an offer, plus visa time.',
  },
}

async function putFixtureMedia(db: PrismaClient, file: string, key: string) {
  const src = path.join(process.cwd(), 'public', 'seed-media', file)
  if (STORAGE_KIND === 'database') {
    const data = new Uint8Array(await readFile(src))
    const contentType = contentTypeFor(key)
    await db.mediaObject.upsert({ where: { key }, create: { key, contentType, data }, update: { data } })
    return
  }
  await mkdir(path.dirname(path.join(STORAGE_ROOT, key)), { recursive: true })
  await copyFile(src, path.join(STORAGE_ROOT, key))
}

export async function applyFixtures(
  db: PrismaClient,
  opts: { now?: Date; dryRun?: boolean } = {},
): Promise<FixtureReport> {
  const T = opts.now ?? new Date()
  const dry = !!opts.dryRun
  const report: FixtureReport = { created: [], updated: [], skipped: [], undo: [] }
  const ago = (ms: number) => new Date(T.getTime() - ms)

  // One pass per version. Otherwise a later deploy would undo what a tester changed back on purpose.
  const at = await db.setting.findUnique({ where: { key: 'fixture_version' } })
  if (at?.value === FIXTURE_VERSION) return report

  const people = await db.user.findMany({ where: { seedKey: { not: null } }, include: { candidate: true } })
  const user = Object.fromEntries(people.map((u) => [u.seedKey!, u]))
  const profile = (k: string) => user[k]?.candidate ?? null
  const companyOf = async (k: string) =>
    user[k]
      ? ((await db.companyMember.findFirst({ where: { userId: user[k].id }, include: { company: true } }))
          ?.company ?? null)
      : null
  const company = {
    NS: await companyOf('rec-kavya'),
    KF: await companyOf('rec-sneha'),
    AN: await companyOf('rec-omar'),
  }
  if (!company.NS || !company.KF || !company.AN || !profile('cand-ananya')) {
    report.skipped.push('sample companies are missing; nothing to extend')
    return report
  }

  // 1. Portrait reels for seeded pitches that still point at their original media.
  for (const p of SAMPLE_PEOPLE) {
    const c = profile(p.key)
    const mp4 = fixtureMediaKey(p.key, 'mp4')!
    const jpg = fixtureMediaKey(p.key, 'jpg')!
    const pitch = c && (await db.pitch.findFirst({ where: { candidateId: c.id, version: 1 } }))
    if (!c || !pitch) {
      report.skipped.push(`reel ${p.key}: no seeded pitch`)
      continue
    }
    const hasVideo = existsSync(path.join(process.cwd(), 'public', 'seed-media', `${p.key}.mp4`))
    const videoKey = hasVideo ? mp4 : null
    if (pitch.posterKey === jpg && (pitch.videoKey === videoKey || !hasVideo)) continue
    const original = pitch.videoKey === null || pitch.videoKey === `pitches/${c.id}/v1.mp4`
    if (!original || pitch.transcript !== pitch.originalTranscript) {
      report.skipped.push(`reel ${p.key}: changed by a tester`)
      continue
    }
    if (!dry) {
      if (hasVideo) await putFixtureMedia(db, `${p.key}.mp4`, mp4)
      await putFixtureMedia(db, `${p.key}.jpg`, jpg)
      await db.pitch.update({ where: { id: pitch.id }, data: { videoKey, posterKey: jpg, hasAudio: false } })
    }
    report.updated.push(`reel ${p.key}`)
    report.undo.push(
      `Pitch ${pitch.id}: videoKey=${pitch.videoKey} posterKey=${pitch.posterKey} hasAudio=${pitch.hasAudio}`,
    )
  }

  // 2. Harini agreed to share her details with Northbridge for this one role.
  const harini = profile('cand-harini')
  const r101 = await db.role.findFirst({ where: { ref: 'MG-0101', companyId: company.NS.id } })
  const said =
    harini &&
    r101 &&
    (await db.swipe.findFirst({
      where: { side: 'CANDIDATE', roleId: r101.id, candidateId: harini.id, action: 'INTERESTED' },
    }))
  if (said && !said.shareConsentAt) {
    if (!dry) await db.swipe.update({ where: { id: said.id }, data: { shareConsentAt: ago(1 * D) } })
    report.updated.push('consent cand-harini MG-0101')
    report.undo.push(`Swipe ${said.id}: shareConsentAt=null`)
  }

  // 3. Select: approved terms on the seeded requests and recorded permission for each shortlisted person.
  const terms = (cur: string, fee: number, taxId: string | null) =>
    selectTerms(fee, cur as Currency, taxId) as unknown as Prisma.InputJsonValue
  const permit = async (
    req: { id: string; companyId: string; roleId: string; briefVersion: number },
    key: string,
    kind: PermissionKind,
    status: 'GRANTED' | 'REVOKED' = 'GRANTED',
  ) => {
    const c = profile(key)!
    const where = { requestId_candidateId_kind: { requestId: req.id, candidateId: c.id, kind } }
    if (await db.selectPermission.findUnique({ where })) return
    if (!dry) {
      const row = await db.selectPermission.create({
        data: {
          requestId: req.id,
          companyId: req.companyId,
          roleId: req.roleId,
          candidateId: c.id,
          briefVersion: req.briefVersion,
          kind,
          fields: [...(kind === 'SHORTLIST' ? SHORTLIST_FIELDS : INTRODUCTION_FIELDS)],
          status,
          source: 'FIXTURE',
          evidenceRef: 'Sample evidence: fictional call note',
          actorId: user[key].id,
          decidedAt: ago(3 * D),
          expiresAt: new Date(T.getTime() + 60 * D),
          revokedAt: status === 'REVOKED' ? ago(1 * D) : null,
        },
      })
      report.undo.push(`SelectPermission ${row.id}: delete`)
    }
    report.created.push(`permission ${kind} ${key}`)
  }
  for (const [ref, owner] of [
    ['MG-0108', 'rec-omar'],
    ['MG-0102', 'rec-kavya'],
  ]) {
    const req = await db.selectRequest.findFirst({
      where: { role: { ref }, requestedById: user[owner]?.id },
      include: { entries: { include: { candidate: { include: { user: true } } } }, company: true },
      orderBy: { createdAt: 'asc' },
    })
    if (!req) {
      report.skipped.push(`select ${ref}: not found`)
      continue
    }
    if (!req.approvedAt) {
      if (!dry)
        await db.selectRequest.update({
          where: { id: req.id },
          data: {
            approvedAt: req.createdAt,
            approvedById: req.requestedById,
            kickoffAt: req.createdAt,
            lastContactAt: ago(1 * D),
            terms: terms(req.feeCurrency, req.feeMinor, req.company.taxId),
          },
        })
      report.updated.push(`select terms ${ref}`)
      report.undo.push(`SelectRequest ${req.id}: approvedAt=null terms=null kickoffAt=null`)
    }
    for (const e of req.entries) {
      const key = e.candidate.user.seedKey ?? ''
      const x = S1_EVIDENCE[key]
      if (!x || ref !== 'MG-0108') {
        report.skipped.push(`select ${ref} ${key}: added by a tester, needs its own permission`)
        continue
      }
      if (!e.availability) {
        const must = ((req.brief as { mustHaves?: string[] }).mustHaves ?? []) as string[]
        if (!dry)
          await db.selectCandidate.update({
            where: { id: e.id },
            data: {
              mustHaveEvidence: must.map((criterion, i) => ({ criterion, evidence: x.evidence[i] ?? '' })),
              availability: x.availability,
              availabilityCheckedAt: ago(2 * D),
              publishedAt: req.shortlistSharedAt,
            },
          })
        report.updated.push(`select evidence ${key}`)
        report.undo.push(`SelectCandidate ${e.id}: mustHaveEvidence=[] availability=''`)
      }
      await permit(req, key, 'SHORTLIST')
      // Joseph agreed to be shown, but wants to be asked again before his contact details are released.
      if (key !== 'cand-joseph') await permit(req, key, 'INTRODUCTION')
    }
  }

  // Shortlists that testers published before cards carried their own date.
  for (const r of await db.selectRequest.findMany({
    where: { shortlistSharedAt: { not: null } },
    include: { entries: { where: { publishedAt: null } } },
  })) {
    const ids = r.entries.filter((e) => e.createdAt <= r.shortlistSharedAt!).map((e) => e.id)
    if (!ids.length) continue
    if (!dry)
      await db.selectCandidate.updateMany({
        where: { id: { in: ids } },
        data: { publishedAt: r.shortlistSharedAt },
      })
    report.updated.push(`published date on ${ids.length} cards of ${r.id}`)
  }

  // 4. Two closed chapters: a paused role whose Select order was refunded, and a contract hire that ended.
  const skill = async (name: string) => (await db.skill.findUnique({ where: { name } }))?.id
  const makeRole = async (
    ref: string,
    data: Omit<Prisma.RoleUncheckedCreateInput, 'ref' | 'payPeriod'> & { payPeriod: string },
    skills: string[],
  ) => {
    const hit = await db.role.findUnique({ where: { ref } })
    if (hit) return { row: hit, made: false }
    report.created.push(`role ${ref}`)
    if (dry) return { row: null, made: true }
    const ids = (await Promise.all(skills.map(skill))).filter((x): x is string => !!x)
    const row = await db.role.create({
      data: { ...data, ref, skills: { create: ids.map((skillId) => ({ skillId, minLevel: 3 })) } },
    })
    report.undo.push(`Role ${row.id}: delete`)
    return { row, made: true }
  }
  await makeRole(
    'MG-S101',
    {
      companyId: company.AN.id,
      createdById: user['rec-omar'].id,
      hiringManagerId: user['rec-omar'].id,
      title: 'Inbound Shift Lead',
      roleFamily: 'OPERATIONS',
      seniority: 'MID',
      city: 'Dubai',
      country: 'AE',
      workMode: 'ONSITE',
      payMinMinor: 700000,
      payMaxMinor: 950000,
      payCurrency: 'AED',
      payPeriod: 'MONTH',
      summary: 'Lead the inbound dock on the day shift. On hold while the site plan changes.',
      mustHaves: ['3+ years on a warehouse floor', 'Has led a shift'],
      status: 'PAUSED',
      publishedAt: ago(50 * D),
      createdAt: ago(52 * D),
    },
    ['Warehouse Operations'],
  )
  const ended = await makeRole(
    'MG-S102',
    {
      companyId: company.KF.id,
      createdById: user['rec-sneha'].id,
      hiringManagerId: user['rec-sneha'].id,
      title: 'React Native Contractor',
      roleFamily: 'ENGINEERING',
      seniority: 'MID',
      employmentType: 'CONTRACT',
      contractMonths: 2,
      city: 'Mumbai',
      country: 'IN',
      workMode: 'REMOTE',
      payMinMinor: 160000000,
      payMaxMinor: 240000000,
      payCurrency: 'INR',
      payPeriod: 'YEAR',
      summary: 'A two-month contract to ship the first mobile release.',
      mustHaves: ['Has shipped a React Native app'],
      status: 'FILLED',
      hires: 1,
      publishedAt: ago(120 * D),
      closedAt: ago(95 * D),
      closeReason: 'Filled through MIYO',
      createdAt: ago(121 * D),
    },
    ['React'],
  )

  const pay = async (
    co: NonNullable<typeof company.AN>,
    purpose: string,
    amount: number,
    when: Date,
    ref: string,
    description: string,
    status: 'SUCCEEDED' | 'REFUNDED',
  ) => {
    const currency = co.billingCurrency as Currency
    const tax = taxFor(currency, co.taxId, amount)
    const p = await db.payment.create({
      data: {
        companyId: co.id,
        purpose,
        amountMinor: amount,
        taxMinor: tax.total,
        totalMinor: amount + tax.total,
        currency,
        method: 'CARD',
        methodLast4OrHandle: '4242',
        status,
        providerRef: `seed_${ref}`,
        paidAt: when,
        fulfilledAt: when,
        refundedAt: status === 'REFUNDED' ? ago(20 * D) : null,
        refundNote: status === 'REFUNDED' ? 'Fewer than 3 people agreed by the due date' : null,
        createdAt: when,
      },
    })
    const seqKey = currency === 'INR' ? 'invoice_seq_in' : 'invoice_seq_ae'
    const n = Number((await db.setting.findUnique({ where: { key: seqKey } }))?.value ?? 0) + 1
    await db.setting.upsert({
      where: { key: seqKey },
      create: { key: seqKey, value: String(n) },
      update: { value: String(n) },
    })
    await db.invoice.create({
      data: {
        paymentId: p.id,
        number: invoiceNumber(currency, when.getUTCFullYear(), n),
        taxType: tax.type,
        taxRateBp: tax.rateBp,
        billedTo: { name: co.billingName || co.legalName, address: co.billingAddress, taxId: co.taxId },
        issuedAt: when,
        lines: [
          { description, amountMinor: amount },
          ...tax.lines.map((l) => ({ description: l.label, amountMinor: l.amountMinor, tax: true })),
        ],
      },
    })
    report.undo.push(`Payment ${p.id}: delete`)
    return p
  }

  const AN = company.AN
  const brief = (mustHaves: string[], extra = {}) => ({
    mustHaves,
    dealBreakers: '',
    idealBackground: '',
    interviewAvailability: ['Tue 10:00', 'Thu 15:00'],
    hiringManagerNotes: '',
    ...extra,
  })
  const request = async (
    ref: string,
    data: Partial<Prisma.SelectRequestUncheckedCreateInput> & { createdAt: Date; status: string },
    must: string[],
    payment?: { ref: string; status: 'SUCCEEDED' | 'REFUNDED' },
  ) => {
    const role = await db.role.findFirst({ where: { ref, companyId: AN.id } })
    if (!role) {
      if (!(dry && report.created.includes(`role ${ref}`))) report.skipped.push(`select ${ref}: no role`)
      else report.created.push(`select ${ref}`)
      return null
    }
    if (await db.selectRequest.count({ where: { roleId: role.id } })) return null
    report.created.push(`select ${ref}`)
    if (dry) return null
    const paid =
      payment &&
      (await pay(
        AN,
        'SELECT_FEE',
        109900,
        data.createdAt,
        payment.ref,
        `MIYO Select shortlist: ${role.title} (${ref})`,
        payment.status,
      ))
    const row = await db.selectRequest.create({
      data: {
        companyId: AN.id,
        roleId: role.id,
        requestedById: user['rec-omar'].id,
        brief: brief(must),
        feeMinor: 109900,
        feeCurrency: 'AED',
        paymentId: paid?.id ?? null,
        approvedAt: data.createdAt,
        approvedById: user['rec-omar'].id,
        terms: terms('AED', 109900, AN.taxId),
        kickoffAt: paid ? data.createdAt : null,
        ...data,
      },
    })
    report.undo.push(`SelectRequest ${row.id}: delete`)
    return row
  }
  await request('MG-0107', { status: 'AWAITING_PAYMENT', createdAt: ago(1 * D) }, [
    '3+ years of test automation',
    'Playwright or Cypress',
    'Clear bug reports',
  ])
  await request(
    'MG-0106',
    {
      status: 'IN_PROGRESS',
      createdAt: ago(8 * D),
      dueAt: ago(1 * D),
      assignedAdminId: user['admin-yusuf'].id,
      lastContactAt: ago(2 * D),
      stats: { scored: 22, contacted: 6, interested: 2, screened: 2 },
    },
    ['Runs Kubernetes in production', 'Terraform', 'On-call experience'],
    { ref: 'select_fee_overdue', status: 'SUCCEEDED' },
  )
  const closed = await request(
    'MG-S101',
    {
      status: 'CLOSED',
      outcome: 'NO_HIRE',
      createdAt: ago(30 * D),
      dueAt: ago(23 * D),
      shortlistSharedAt: ago(24 * D),
      closedAt: ago(20 * D),
      assignedAdminId: user['admin-yusuf'].id,
      lastContactAt: ago(20 * D),
      stats: { scored: 31, contacted: 9, interested: 4, screened: 3 },
    },
    ['3+ years on a warehouse floor', 'Has led a shift', 'Can work Saturdays'],
    { ref: 'select_fee_refunded', status: 'REFUNDED' },
  )
  if (closed) {
    for (const [i, k] of ['cand-imran', 'cand-joseph', 'cand-ravi'].entries()) {
      await db.selectCandidate.create({
        data: {
          requestId: closed.id,
          candidateId: profile(k)!.id,
          rank: i + 1,
          score: 84 - i * 5,
          whyPicked: 'Has led a warehouse shift and can start within the notice limit.',
          strengths: ['Shift leadership'],
          worthAsking: ['Are Saturdays workable every week?'],
          mustHaveEvidence: S1_EVIDENCE[k].evidence.map((evidence, n) => ({
            criterion: ['3+ years on a warehouse floor', 'Has led a shift', 'Can work Saturdays'][n],
            evidence,
          })),
          availability: S1_EVIDENCE[k].availability,
          availabilityCheckedAt: ago(25 * D),
          publishedAt: ago(24 * D),
          candidateConfirmedAt: ago(25 * D),
          decision: 'PASS',
          passReason: 'Role put on hold',
          decidedAt: ago(21 * D),
        },
      })
      await permit(closed, k, 'SHORTLIST', k === 'cand-ravi' ? 'REVOKED' : 'GRANTED')
    }
  }

  // 5. Hire with its mock-only webhook, private note and offer trail.
  const zoya = profile('cand-zoya')
  if (ended.made && zoya) {
    report.created.push('hire cand-zoya MG-S102')
    if (!dry && ended.row) {
      const at = (d: number) => ago(d * D)
      const m = await db.match.create({
        data: {
          roleId: ended.row.id,
          companyId: company.KF.id,
          candidateId: zoya.id,
          requestedById: user['rec-sneha'].id,
          requestSnapshot: { title: ended.row.title },
          status: 'HIRED',
          stage: 'HIRED',
          fitScore: 78,
          requestedAt: at(118),
          respondBy: at(116),
          acceptedAt: at(117),
          companyReplyBy: at(115),
          companyFirstReplyAt: at(117),
          hiredStartDate: at(90).toISOString().slice(0, 10),
          offeredPay: '₹1.6 lakh a month, two-month contract',
          closedAt: at(95),
          createdAt: at(118),
          notes: {
            create: {
              authorId: user['rec-sneha'].id,
              body: 'Strong on release process. Ask about the Android build times.',
              createdAt: at(110),
            },
          },
          messages: {
            create: [
              { kind: 'SYSTEM', body: 'Match made.', createdAt: at(117), readAt: at(117) },
              {
                kind: 'TEXT',
                senderUserId: user['rec-sneha'].id,
                body: 'Hi Zoya, we need two months of help to get the first release out. Interested?',
                createdAt: at(117),
                readAt: at(116),
              },
              {
                kind: 'TEXT',
                senderUserId: user['cand-zoya'].id,
                body: 'Yes, that fits between two longer projects.',
                createdAt: at(116),
                readAt: at(116),
              },
            ],
          },
          events: {
            create: ['NEW', 'CHATTING', 'INTERVIEWED', 'OFFER', 'HIRED'].map((toStage, i, all) => ({
              fromStage: i ? all[i - 1] : null,
              toStage,
              createdAt: at(117 - i * 5),
            })),
          },
        },
      })
      const key = monthKey(at(118))
      await db.unlockLedger.createMany({
        data: [
          ...((await db.unlockLedger.count({
            where: { companyId: company.KF.id, reason: 'MONTHLY_GRANT', periodKey: key },
          }))
            ? []
            : [
                {
                  companyId: company.KF.id,
                  delta: 5,
                  bucket: 'PLAN',
                  reason: 'MONTHLY_GRANT',
                  periodKey: key,
                  createdAt: at(118),
                },
              ]),
          {
            companyId: company.KF.id,
            delta: -1,
            bucket: 'PLAN',
            reason: 'MATCH_REQUEST',
            periodKey: key,
            matchId: m.id,
            byUserId: user['rec-sneha'].id,
            createdAt: at(118),
          },
        ],
      })
      const payload = { event: 'hire', sample: true, roleRef: 'MG-S102', startDate: m.hiredStartDate }
      const stamp = Math.floor(at(95).getTime() / 1000)
      await db.outboundWebhook.create({
        data: {
          matchId: m.id,
          payload,
          signature: signWebhook(stamp, JSON.stringify(payload)),
          timestamp: stamp,
          status: 'MOCK_SENT',
          createdAt: at(95),
        },
      })
      report.undo.push(`Match ${m.id}: delete`)
    }
  }

  // 6. An unanswered request that came back as a credit, bought credits, a blocked company and a share link.
  const rohan = profile('cand-rohan')
  const r102 = await db.role.findFirst({ where: { ref: 'MG-0102', companyId: company.NS.id } })
  if (rohan && r102 && !(await db.match.count({ where: { roleId: r102.id, candidateId: rohan.id } }))) {
    report.created.push('expired request cand-rohan MG-0102')
    if (!dry) {
      const when = ago(40 * D)
      const key = monthKey(when)
      const m = await db.match.create({
        data: {
          roleId: r102.id,
          companyId: company.NS.id,
          candidateId: rohan.id,
          requestedById: user['rec-kavya'].id,
          requestSnapshot: { title: r102.title },
          status: 'EXPIRED',
          expiredReason: 'CANDIDATE_NO_RESPONSE',
          fitScore: 48,
          requestedAt: when,
          respondBy: new Date(when.getTime() + 2 * D),
          createdAt: when,
        },
      })
      const base = { companyId: company.NS.id, bucket: 'PLAN', periodKey: key, matchId: m.id }
      if (
        !(await db.unlockLedger.count({
          where: { companyId: base.companyId, reason: 'MONTHLY_GRANT', periodKey: key },
        }))
      )
        await db.unlockLedger.create({
          data: { ...base, matchId: null, delta: 50, reason: 'MONTHLY_GRANT', createdAt: when },
        })
      const spend = await db.unlockLedger.create({
        data: {
          ...base,
          delta: -1,
          reason: 'MATCH_REQUEST',
          byUserId: user['rec-kavya'].id,
          createdAt: when,
        },
      })
      await db.match.update({ where: { id: m.id }, data: { unlockLedgerId: spend.id } })
      await db.unlockLedger.create({
        data: {
          ...base,
          delta: 1,
          reason: 'REFUND',
          note: 'CANDIDATE_NO_RESPONSE',
          createdAt: new Date(when.getTime() + 2 * D),
        },
      })
      report.undo.push(`Match ${m.id} and its ledger rows: delete`)
    }
  }
  if (!(await db.payment.count({ where: { providerRef: 'seed_extra_unlocks' } }))) {
    report.created.push('purchased credits Al Noor')
    if (!dry) {
      const p = await pay(
        AN,
        'EXTRA_UNLOCKS',
        7500,
        ago(12 * D),
        'extra_unlocks',
        '5 extra unlocks at AED 15 each',
        'SUCCEEDED',
      )
      await db.unlockLedger.create({
        data: {
          companyId: AN.id,
          delta: 5,
          bucket: 'PURCHASED',
          reason: 'PURCHASE',
          periodKey: monthKey(ago(12 * D)),
          paymentId: p.id,
          createdAt: ago(12 * D),
        },
      })
    }
  }
  const hh = await companyOf('rec-rahul')
  if (rohan && hh && !(await db.blockedCompany.count({ where: { candidateId: rohan.id } }))) {
    report.created.push('blocked company cand-rohan')
    if (!dry) await db.blockedCompany.create({ data: { candidateId: rohan.id, companyId: hh.id } })
  }
  if (harini && r101 && !(await db.shareLink.count({ where: { roleId: r101.id } }))) {
    report.created.push('share link MG-0101')
    if (!dry)
      await db.shareLink.create({
        data: {
          token: crypto.randomUUID().replaceAll('-', ''),
          roleId: r101.id,
          candidateId: harini.id,
          createdById: user['rec-kavya'].id,
          expiresAt: new Date(T.getTime() + 5 * D),
        },
      })
  }

  // 7. An expired exam, so "scores lapse after a year" can be seen working.
  const priya = profile('cand-priya')
  const python = await skill('Python')
  if (
    priya &&
    python &&
    !(await db.assessment.count({ where: { candidateId: priya.id, skillId: python } }))
  ) {
    report.created.push('expired exam cand-priya')
    if (!dry)
      await db.assessment.create({
        data: {
          candidateId: priya.id,
          type: 'EXAM',
          skillId: python,
          status: 'SCORED',
          startedAt: ago(401 * D),
          submittedAt: ago(400 * D),
          scoredAt: ago(400 * D),
          score: 71,
          verdict: 'SOLID',
          published: true,
          expiresAt: ago(35 * D),
          createdAt: ago(401 * D),
        },
      })
  }

  if (!dry)
    await db.setting.upsert({
      where: { key: 'fixture_version' },
      create: { key: 'fixture_version', value: FIXTURE_VERSION },
      update: { value: FIXTURE_VERSION },
    })
  return report
}
