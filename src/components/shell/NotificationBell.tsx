import Link from 'next/link'
import { Bell } from '@/components/icons'

export function NotificationBell({ href, count }: { href: string; count: number }) {
  return (
    <Link
      href={href}
      aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
      className="relative grid size-11 place-items-center rounded-[10px] text-primary hover:bg-surface"
    >
      <Bell size={20} strokeWidth={1.8} aria-hidden />
      {count > 0 && (
        <span className="tabular absolute right-[5px] top-[5px] inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-brand-gold px-1 text-[0.75rem] font-bold text-on-brand-gold ring-2 ring-surface-card">
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}
