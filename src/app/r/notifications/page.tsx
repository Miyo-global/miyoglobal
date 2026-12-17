import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { NotificationList } from '@/components/shared/NotificationList'
import { NotificationPrefs } from '@/components/shared/NotificationPrefs'
import { Card } from '@/components/ui/Misc'
import { readPrefs } from '@/lib/notify-prefs'

export const metadata = { title: 'Notifications' }

export default async function Page() {
  const u = await pageUser('RECRUITER')
  const row = await db.user.findUniqueOrThrow({ where: { id: u.id }, select: { notifyPrefs: true } })
  return (
    <NotificationList
      userId={u.id}
      country={u.country}
      title="Notifications"
      aside={
        <Card as="section">
          <h2 className="font-heading text-h3 text-primary">Notification settings</h2>
          <p className="mb-md mt-xs text-body-sm text-text-secondary">
            Choose where each kind of update reaches you.
          </p>
          <NotificationPrefs initial={readPrefs(row.notifyPrefs)} />
        </Card>
      }
    />
  )
}
