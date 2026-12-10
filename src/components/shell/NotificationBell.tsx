import Link from 'next/link'
import { Bell } from '@/components/icons'

export function NotificationBell({ href, count, light }: { href: string; count: number; light?: boolean }) {
  return (
    <Link
      href={href}
      aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
      className={`relative flex h-11 w-11 items-center justify-center rounded-md ${light ? 'text-white hover:bg-navy-800' : 'text-navy-900 hover:bg-stone-100'}`}
    >
      <Bell size={20} strokeWidth={1.5} />
      {count > 0 && (
        <span className="absolute right-1.5 top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-gold-500 px-1 font-mono text-[11px] text-navy-900">
          {count}
        </span>
      )}
    </Link>
  )
}
