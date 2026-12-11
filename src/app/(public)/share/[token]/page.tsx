import { notFound } from 'next/navigation'
import { resolveShare } from '@/server/services/share'
import { Wordmark } from '@/components/shell/Wordmark'
import { ProfileView } from '@/components/domain/ProfileView'
import { formatDate } from '@/lib/dates'
import { now } from '@/server/clock'

export const metadata = { title: 'Shared candidate', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'

export default async function SharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const r = await resolveShare(token)
  if (r.state === 'missing') notFound()
  return (
    <div className="min-h-screen">
      <header className="border-b border-outline bg-surface-card">
        <div className="mx-auto flex h-14 max-w-content items-center px-4 sm:px-6">
          <Wordmark href="/" />
        </div>
      </header>
      <main className="mx-auto max-w-content px-4 py-8 sm:px-6">
        {r.state === 'ok' ? (
          <div className="space-y-4">
            <p className="text-body-sm text-text-secondary">
              Shared by {r.by}, {r.company} · expires {r.expires.replace(/ \d{4}$/, '')} · for {r.role.title}{' '}
              (<span className="font-mono">{r.role.ref}</span>)
            </p>
            <ProfileView
              v={r.card}
              fit={r.card.fit}
              watermark={`Viewed by ${r.company} · ${formatDate(await now())}`}
            />
          </div>
        ) : (
          <div className="mx-auto max-w-candidate py-16 text-center">
            <h1 className="font-headline text-headline-lg-mobile text-primary">This link is not available</h1>
            <p className="mt-3 text-body-md text-on-surface">
              {r.state === 'expired'
                ? `This link expired on ${r.date}. Ask ${r.by} for a new one.`
                : r.state === 'revoked'
                  ? `This link was turned off on ${r.date}. Ask ${r.by} for a new one.`
                  : 'This candidate is no longer visible.'}
            </p>
          </div>
        )}
      </main>
    </div>
  )
}
