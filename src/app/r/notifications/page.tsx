import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { NotificationList } from '@/components/shared/NotificationList'
import { NotificationPrefs } from '@/components/shared/NotificationPrefs'
import { readPrefs } from '@/lib/notify-prefs'

export const metadata = { title: 'Notifications' }

export default async function Page() {
  const u = await pageUser('RECRUITER')
  const row = await db.user.findUniqueOrThrow({ where: { id: u.id }, select: { notifyPrefs: true } })
  return (
    <div className="flex flex-col gap-xl">
      <NotificationList userId={u.id} country={u.country} title="Activity centre" />
      <details className="rounded-md border border-outline bg-surface-card p-lg">
        <summary className="cursor-pointer text-title-md text-primary">Notification settings</summary>
        <div className="mt-md">
          <NotificationPrefs initial={readPrefs(row.notifyPrefs)} />
        </div>
      </details>
    </div>
  )
}
