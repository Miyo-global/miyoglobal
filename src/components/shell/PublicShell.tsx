import Link from 'next/link'
import { Wordmark } from './Wordmark'

export function PublicHeader() {
  return (
    <header className="border-b border-outline bg-surface">
      <div className="mx-auto flex h-16 max-w-content items-center justify-between px-4 sm:px-6">
        <Wordmark />
        <nav className="flex items-center gap-1 text-body-sm font-medium" aria-label="Main">
          <Link
            href="/pricing"
            className="flex h-11 items-center rounded px-3 text-on-surface hover:bg-surface-container"
          >
            Pricing
          </Link>
          <Link
            href="/login"
            className="flex h-10 items-center rounded bg-primary px-4 text-on-primary hover:bg-secondary-navy"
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
    <footer className="mt-24 border-t border-outline">
      <div className="mx-auto flex max-w-content flex-col gap-3 px-4 py-8 text-body-sm text-text-secondary sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>MIYO Global · Hyderabad and Ras Al Khaimah · Beta build with sample data</p>
        <nav className="flex gap-4" aria-label="Legal">
          <Link href="/legal/privacy" className="hover:text-primary">
            Privacy
          </Link>
          <Link href="/legal/terms" className="hover:text-primary">
            Terms
          </Link>
          <Link href="/legal/recruitment-notice" className="hover:text-primary">
            Recruitment notice
          </Link>
        </nav>
      </div>
    </footer>
  )
}
