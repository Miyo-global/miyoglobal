import Link from 'next/link'
import { Bell } from '@/components/icons'

export function NotificationBell({ href, count, light }: { href: string; count: number; light?: boolean }) {
  return (
    <Link
      href={href}
      aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
      className={`relative flex h-11 w-11 items-center justify-center rounded ${light ? 'text-on-primary hover:bg-secondary-navy' : 'text-primary hover:bg-surface-container'}`}
    >
      <Bell size={20} strokeWidth={1.5} />
      {count > 0 && (
        <span className="absolute right-1.5 top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-gold px-1 font-mono text-label-md text-primary">
          {count}
        </span>
      )}
    </Link>
  )
}
