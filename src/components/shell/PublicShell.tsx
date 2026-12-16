import Link from 'next/link'
import { Logo } from './Wordmark'

const NAV: [string, string][] = [
  ['/#how-it-works', 'How it works'],
  ['/pricing', 'Pricing'],
  ['/#for-candidates', 'For candidates'],
]

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-outline bg-surface">
      <div className="mx-auto flex h-[72px] max-w-content items-center justify-between gap-xl px-lg sm:px-xl">
        <Link href="/" className="flex shrink-0 items-center gap-md rounded">
          <Logo className="h-9" />
          <span className="font-headline text-title-md tracking-tight text-primary max-[419px]:sr-only">
            MIYO Global
          </span>
        </Link>
        <nav aria-label="Primary navigation" className="hidden items-center gap-xl lg:flex">
          {NAV.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="text-label-lg text-text-secondary transition-colors duration-state-change hover:text-primary"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-xs">
          <Link
            href="/pricing"
            className="inline-flex min-h-[44px] items-center rounded px-md text-label-lg text-primary hover:bg-surface-container lg:hidden"
          >
            Pricing
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center rounded border border-field bg-surface-card px-lg text-label-lg text-primary hover:bg-surface-container"
          >
            Sign in
          </Link>
        </div>
      </div>
    </header>
  )
}

export function PublicFooter() {
  const col = 'flex flex-col gap-sm text-body-sm'
  const a = 'text-outline-strong hover:text-on-deep-navy'
  return (
    <footer className="border-t border-outline bg-deep-navy py-3xl text-on-deep-navy">
      <div className="mx-auto grid max-w-content grid-cols-1 gap-2xl px-lg sm:px-xl md:grid-cols-4">
        <div className="flex flex-col gap-md">
          <div className="flex items-center gap-sm">
            <Logo />
            <span className="font-headline text-title-md text-on-deep-navy">MIYO Global</span>
          </div>
          <p className="text-body-sm text-outline-strong">
            We introduce people who want the interview, in India and the UAE.
          </p>
          <a
            href="mailto:beta@miyoglobal.com"
            className="font-mono text-mono-sm text-brand-gold hover:underline"
          >
            beta@miyoglobal.com
          </a>
        </div>
        <nav aria-label="For employers" className={col}>
          <span className="text-label-md text-on-deep-navy">For employers</span>
          <Link href="/#sample-shortlist" className={a}>
            See a sample
          </Link>
          <Link href="/pricing" className={a}>
            Pricing
          </Link>
          <Link href="/login?next=/r/select" className={a}>
            Start a hiring brief
          </Link>
        </nav>
        <nav aria-label="For candidates" className={col}>
          <span className="text-label-md text-on-deep-navy">For candidates</span>
          <Link href="/#for-candidates" className={a}>
            How it works for you
          </Link>
          <Link href="/login?next=/c/pitch" className={a}>
            Record a pitch
          </Link>
        </nav>
        <nav aria-label="Legal" className={col}>
          <span className="text-label-md font-semibold text-on-deep-navy">Legal</span>
          <Link href="/legal/privacy" className={a}>
            Privacy policy
          </Link>
          <Link href="/legal/terms" className={a}>
            Terms
          </Link>
          <Link href="/legal/recruitment-notice" className={a}>
            Recruitment notice
          </Link>
        </nav>
      </div>
      <p className="mx-auto mt-2xl max-w-content px-lg text-body-sm text-outline-strong sm:px-xl">
        MIYO Global · Hyderabad and Ras Al Khaimah · Private beta with fictional people and test payments
      </p>
    </footer>
  )
}
