'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/cn'

const TABS: [string, string][] = [
  ['/legal/privacy', 'Privacy'],
  ['/legal/terms', 'Terms'],
  ['/legal/recruitment-notice', 'Recruitment notice'],
]

export function LegalTabs() {
  const path = usePathname()
  return (
    <nav
      aria-label="Legal documents"
      className="flex w-fit max-w-full flex-wrap gap-xs rounded-md bg-surface-container p-xs"
    >
      {TABS.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? 'page' : undefined}
          className={cn(
            'inline-flex min-h-[44px] items-center rounded-[10px] px-md text-label-md transition-colors duration-fast',
            path === href
              ? 'bg-surface-card text-primary shadow-1'
              : 'text-text-secondary hover:text-primary',
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
