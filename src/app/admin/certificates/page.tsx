import Link from 'next/link'
import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { now } from '@/server/clock'
import { storage } from '@/server/adapters/storage'
import { DefList, EmptyState, PageHeader } from '@/components/ui/Misc'
import { buttonClass } from '@/components/ui/Button'
import { ActionButton } from '@/components/admin/ActionButton'
import { ChevronRight, FileBadge, FileText } from '@/components/icons'
import { formatDate, formatDateTime, relativeAge } from '@/lib/dates'
import { cn } from '@/lib/cn'

export const metadata = { title: 'Certificates' }

const IMAGE = /\.(png|jpe?g|webp|gif)$/i

export default async function Certificates({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const sp = await searchParams
  const t = await now()
  const rows = await db.certificate.findMany({
    where: { status: 'PENDING' },
    include: { candidate: true },
    orderBy: { createdAt: 'asc' },
  })
  const skills = Object.fromEntries((await db.skill.findMany()).map((s) => [s.id, s.name]))
  const c = rows.find((r) => r.id === sp.id) ?? rows[0]
  const next = c ? rows[(rows.indexOf(c) + 1) % rows.length] : null
  const url = c?.fileKey ? storage.getSignedUrl(c.fileKey) : null
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Candidate certificate review" kicker="Review">
        Check the issuer, skill and issue date against the document before a verified badge is awarded.{' '}
        <span className="tabular">{rows.length}</span> waiting.
      </PageHeader>
      {!c ? (
        <EmptyState icon={FileBadge}>No certificates waiting.</EmptyState>
      ) : (
        <div className="grid min-w-0 items-start gap-5 lg:grid-cols-[minmax(240px,300px)_minmax(0,1fr)]">
          <nav
            aria-label="Certificate queue"
            className="min-w-0 rounded-xl border border-outline bg-surface-card"
          >
            <p className="border-b border-outline px-lg py-md text-label-sm text-text-secondary">
              Waiting · <span className="tabular">{rows.length}</span> · oldest first
            </p>
            <ul className="divide-y divide-outline">
              {rows.map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/admin/certificates?id=${r.id}`}
                    aria-current={r.id === c.id ? 'true' : undefined}
                    className={cn(
                      'flex flex-col gap-xs border-l-4 px-lg py-md hover:bg-surface',
                      r.id === c.id ? 'border-brand-gold bg-surface' : 'border-transparent',
                    )}
                  >
                    <span className="flex items-start justify-between gap-md">
                      <span className="min-w-0 font-heading text-title-md text-primary">
                        {r.candidate.firstName} {r.candidate.lastName}
                      </span>
                      <span className="tabular shrink-0 text-label-sm text-text-secondary">
                        {relativeAge(t.getTime() - r.createdAt.getTime())}
                      </span>
                    </span>
                    <span className="break-words text-body-sm text-text-secondary">
                      {r.name} · {r.issuer}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <section className="flex min-w-0 flex-col gap-lg rounded-xl border border-outline bg-surface-card p-5 sm:p-[26px]">
            <header className="min-w-0">
              <h2 className="break-words font-heading text-h2 text-primary">{c.name}</h2>
              <p className="mt-xs text-body-sm text-text-secondary">
                {c.candidate.firstName} {c.candidate.lastName} · uploaded {formatDateTime(c.createdAt)}
              </p>
            </header>
            <div className="grid min-w-0 gap-lg md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
              <div className="min-w-0 overflow-hidden rounded-xl border border-outline bg-surface">
                {url && IMAGE.test(c.fileKey ?? '') ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={url} alt={`${c.name} document`} className="max-h-[420px] w-full object-contain" />
                ) : url ? (
                  <iframe
                    src={url}
                    title={`${c.name} document`}
                    className="h-[420px] w-full bg-surface-card"
                  />
                ) : (
                  <div className="flex min-h-[220px] flex-col items-center justify-center gap-sm p-xl text-center">
                    <FileText size={28} strokeWidth={1.5} aria-hidden className="text-text-secondary" />
                    <p className="text-body-md text-text-secondary">
                      No file attached. Ask the candidate for the document or check the issuer directly.
                    </p>
                  </div>
                )}
              </div>
              <div className="flex min-w-0 flex-col gap-md">
                <DefList
                  items={[
                    ['Issuer', c.issuer],
                    ['Issued', formatDate(c.issuedOn)],
                    ['Skill', c.skillId ? (skills[c.skillId] ?? 'Unknown skill') : 'Not linked to a skill'],
                    ['Candidate', `${c.candidate.firstName} ${c.candidate.lastName}`],
                    ['Evidence', url ? 'Document attached' : 'No document'],
                  ]}
                />
                {url && (
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className={buttonClass('secondary', 'sm', 'self-start')}
                  >
                    Open document
                  </a>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-md border-t border-outline pt-lg">
              {next && next.id !== c.id ? (
                <Link
                  href={`/admin/certificates?id=${next.id}`}
                  className="inline-flex min-h-[44px] items-center gap-xs text-label-md font-semibold text-primary hover:text-secondary-navy"
                >
                  Next in queue
                  <ChevronRight size={16} strokeWidth={2} aria-hidden />
                </Link>
              ) : (
                <span />
              )}
              <div className="flex flex-wrap gap-sm">
                <ActionButton
                  url={`/api/admin/certificates/${c.id}/decide`}
                  label="Reject"
                  variant="danger"
                  size="md"
                  body={{ decision: 'REJECTED' }}
                  noteField="note"
                  noteLabel="Reason for the candidate"
                  done="Certificate rejected."
                />
                <ActionButton
                  url={`/api/admin/certificates/${c.id}/decide`}
                  label="Verify"
                  variant="primary"
                  size="md"
                  body={{ decision: 'VERIFIED' }}
                  done="Certificate verified."
                />
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}
