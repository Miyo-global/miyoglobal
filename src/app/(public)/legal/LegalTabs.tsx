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
    <nav aria-label="Legal documents" className="flex flex-wrap gap-sm border-b border-outline pb-lg">
      {TABS.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          aria-current={path === href ? 'page' : undefined}
          className={cn(
            'inline-flex min-h-[40px] items-center rounded px-md text-label-md',
            path === href
              ? 'bg-primary text-on-primary'
              : 'border border-outline bg-surface-card text-on-surface hover:bg-surface-container',
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  )
}
