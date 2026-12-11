import { notFound } from 'next/navigation'
import { resolveShare } from '@/server/services/share'
import { Wordmark } from '@/components/shell/Wordmark'
import { ProfileView } from '@/components/domain/ProfileView'
import { Clock, Lock, ShieldOff } from '@/components/icons'
import { formatDate } from '@/lib/dates'
import { now } from '@/server/clock'

export const metadata = { title: 'Shared candidate', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const r = await resolveShare(token)
  if (r.state === 'missing') notFound()
  const expired = r.state === 'expired'
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="border-b border-outline bg-surface">
        <div className="mx-auto flex h-[72px] max-w-[1120px] items-center gap-md px-xl">
          <Wordmark href="/" />
          <span className="font-headline text-title-md text-primary">· Shared profile</span>
        </div>
      </header>
      <main className="flex-1 py-3xl">
        <div className="mx-auto max-w-[1000px] px-xl">
          {r.state === 'ok' ? (
            <div className="flex flex-col gap-xl">
              <div className="flex flex-col justify-between gap-md rounded-md border border-outline bg-surface-card p-lg sm:flex-row sm:items-center">
                <div className="flex items-center gap-md">
                  <Lock className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                  <p className="text-body-sm">
                    <span className="font-semibold text-primary">Blind share link</span> ·{' '}
                    <span>
                      Shared by {r.by}, {r.company} for {r.role.title} ({r.role.ref}). Personal contact
                      details are concealed.
                    </span>
                  </p>
                </div>
                <span className="shrink-0 font-mono text-mono-sm text-text-secondary">
                  Expires {r.expires}
                </span>
              </div>
              <div className="rounded-lg border border-outline bg-surface-card p-xl">
                <ProfileView
                  v={r.card}
                  fit={r.card.fit}
                  watermark={`Viewed by ${r.company} · ${formatDate(await now())}`}
                />
              </div>
            </div>
          ) : (
            <div className="mx-auto flex max-w-lg flex-col items-center gap-md rounded-md border border-outline bg-surface-card p-3xl text-center">
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-full ${
                  expired
                    ? 'bg-warning-container text-on-warning-container'
                    : 'bg-danger-container text-on-danger-container'
                }`}
              >
                {expired ? (
                  <Clock className="h-6 w-6" aria-hidden="true" />
                ) : (
                  <ShieldOff className="h-6 w-6" aria-hidden="true" />
                )}
              </div>
              <h1 className="font-headline text-headline-md text-primary">
                {expired ? 'This share link has expired' : 'This share link was revoked'}
              </h1>
              <p className="text-body-md text-text-secondary">
                {r.state === 'expired'
                  ? `This link expired on ${r.date}. Ask ${r.by} for a new one.`
                  : r.state === 'revoked'
                    ? `This link was turned off on ${r.date}. Ask ${r.by} for a new one.`
                    : 'This candidate is no longer visible.'}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
