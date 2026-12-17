'use client'

import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { Search } from '@/components/icons'

export function SearchBox({ placeholder, param = 'q' }: { placeholder: string; param?: string }) {
  const sp = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const [v, setV] = useState(sp.get(param) ?? '')
  return (
    <form
      role="search"
      className="relative w-full sm:w-auto"
      onSubmit={(e) => {
        e.preventDefault()
        const next = new URLSearchParams(sp.toString())
        if (v.trim()) next.set(param, v.trim())
        else next.delete(param)
        next.delete('page')
        router.push(`${pathname}?${next}`)
      }}
    >
      <Search
        size={18}
        strokeWidth={1.8}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-text-secondary"
        aria-hidden
      />
      <input
        aria-label={placeholder}
        value={v}
        onChange={(e) => setV(e.target.value)}
        placeholder={placeholder}
        className="h-12 w-full rounded-[10px] border border-field bg-surface-card pl-10 pr-3 text-base text-on-surface placeholder:text-stone-500 hover:border-navy-500 focus:border-primary sm:w-64"
      />
    </form>
  )
}
