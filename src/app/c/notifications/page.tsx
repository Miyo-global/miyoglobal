import { pageUser } from '@/server/auth/session'
import { NotificationList } from '@/components/shared/NotificationList'

export const metadata = { title: 'Notifications' }

export default async function Page() {
  const u = await pageUser('CANDIDATE', { allowOnboarding: true })
  return <NotificationList userId={u.id} country={u.country} />
}
