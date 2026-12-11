import Link from 'next/link'
import { Logo } from './Wordmark'

const NAV: [string, string][] = [
  ['/#how-it-works', 'How it works'],
  ['/#for-candidates', 'For candidates'],
  ['/#for-employers', 'For employers'],
  ['/#miyo-select', 'MIYO Select'],
  ['/pricing', 'Pricing'],
]

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-outline bg-surface">
      <div className="mx-auto flex h-[72px] max-w-[1280px] items-center justify-between gap-xl px-lg sm:px-xl">
        <Link href="/" className="flex shrink-0 items-center gap-md rounded">
          <Logo className="h-9" />
          <span className="font-headline text-title-md tracking-tight text-primary max-[359px]:sr-only">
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
        <div className="flex shrink-0 items-center gap-sm">
          <Link
            href="/pricing"
            className="inline-flex min-h-[44px] items-center rounded px-md text-label-lg text-primary hover:bg-surface-container lg:hidden"
          >
            Pricing
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center justify-center rounded px-lg text-label-lg text-primary transition-colors duration-state-change hover:bg-surface-container"
          >
            Sign in
          </Link>
          <Link
            href="/login"
            className="hidden min-h-[44px] items-center justify-center rounded bg-primary px-xl text-label-lg text-on-primary transition-colors duration-state-change hover:bg-secondary-navy sm:inline-flex"
          >
            Start hiring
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
      <div className="mx-auto grid max-w-[1280px] grid-cols-1 gap-2xl px-lg sm:px-xl md:grid-cols-4">
        <div className="flex flex-col gap-md">
          <div className="flex items-center gap-sm">
            <Logo />
            <span className="font-headline text-title-md text-on-deep-navy">MIYO Global</span>
          </div>
          <p className="text-body-sm text-outline-strong">
            Video-first, skills-based, mutual-consent hiring for India and the UAE.
          </p>
          <a
            href="mailto:beta@miyoglobal.com"
            className="font-mono text-mono-sm text-brand-gold hover:underline"
          >
            beta@miyoglobal.com
          </a>
        </div>
        <nav aria-label="Platform" className={col}>
          <span className="text-label-md font-semibold text-on-deep-navy">Platform</span>
          <Link href="/#how-it-works" className={a}>
            Product overview
          </Link>
          <Link href="/#for-candidates" className={a}>
            Candidate resources
          </Link>
          <Link href="/#for-employers" className={a}>
            Employer resources
          </Link>
        </nav>
        <nav aria-label="Services and pricing" className={col}>
          <span className="text-label-md font-semibold text-on-deep-navy">Services &amp; Pricing</span>
          <Link href="/#miyo-select" className={a}>
            MIYO Select
          </Link>
          <Link href="/pricing" className={a}>
            Pricing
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
      <p className="mx-auto mt-2xl max-w-[1280px] px-lg text-body-sm text-outline-strong sm:px-xl">
        MIYO Global · Hyderabad and Ras Al Khaimah · Beta build with sample data
      </p>
    </footer>
  )
}
