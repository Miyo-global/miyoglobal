import { pageUser } from '@/server/auth/session'
import { NotificationList } from '@/components/shared/NotificationList'

export const metadata = { title: 'Notifications' }

export default async function Page() {
  const u = await pageUser('RECRUITER')
  return <NotificationList userId={u.id} country={u.country} title="Activity centre" />
}
