import Link from 'next/link'
import { Wordmark } from './Wordmark'

export function PublicHeader() {
  return (
    <header className="border-b border-stone-200 bg-paper">
      <div className="mx-auto flex h-16 max-w-content items-center justify-between px-4 sm:px-6">
        <Wordmark />
        <nav className="flex items-center gap-1 text-body-sm font-medium" aria-label="Main">
          <Link
            href="/pricing"
            className="flex h-11 items-center rounded-md px-3 text-stone-800 hover:bg-stone-100"
          >
            Pricing
          </Link>
          <Link
            href="/login"
            className="flex h-10 items-center rounded-md bg-navy-900 px-4 text-white hover:bg-navy-800"
          >
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  )
}

export function PublicFooter() {
  return (
    <footer className="mt-24 border-t border-stone-200">
      <div className="mx-auto flex max-w-content flex-col gap-3 px-4 py-8 text-body-sm text-stone-600 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>MIYO Global · Hyderabad and Ras Al Khaimah · Beta build with sample data</p>
        <nav className="flex gap-4" aria-label="Legal">
          <Link href="/legal/privacy" className="hover:text-navy-900">
            Privacy
          </Link>
          <Link href="/legal/terms" className="hover:text-navy-900">
            Terms
          </Link>
          <Link href="/legal/recruitment-notice" className="hover:text-navy-900">
            Recruitment notice
          </Link>
        </nav>
      </div>
    </footer>
  )
}
