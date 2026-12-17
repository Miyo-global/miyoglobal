import Link from 'next/link'
import { ArrowUpRight } from '@/components/icons'
import { Logo } from './Wordmark'

const NAV: [string, string][] = [
  ['/#how-it-works', 'How it works'],
  ['/#sample-shortlist', 'For employers'],
  ['/#for-candidates', 'For candidates'],
  ['/pricing', 'Pricing'],
]

export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-outline bg-surface-card">
      <div className="mx-auto flex h-[68px] max-w-content items-center justify-between gap-xl px-lg sm:px-2xl lg:h-[84px]">
        <Link href="/" className="flex shrink-0 items-center rounded-[8px]" aria-label="MIYO Global home">
          <Logo className="h-9 lg:h-10" />
        </Link>
        <nav aria-label="Primary navigation" className="hidden items-center gap-2xl lg:flex">
          {NAV.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className="rounded-[8px] text-[0.9375rem] font-semibold text-on-surface transition-colors duration-fast hover:text-navy-600"
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-xs">
          <Link
            href="/pricing"
            className="inline-flex min-h-[44px] items-center rounded-[10px] px-md text-[0.9375rem] font-semibold text-primary hover:bg-surface lg:hidden"
          >
            Pricing
          </Link>
          <Link
            href="/login"
            className="inline-flex min-h-[44px] items-center gap-sm rounded-md bg-primary px-[18px] text-[0.9375rem] font-semibold text-on-primary transition-colors duration-fast hover:bg-secondary-navy lg:min-h-[46px] lg:px-5"
          >
            Sign in
            <ArrowUpRight size={18} strokeWidth={1.8} aria-hidden />
          </Link>
        </div>
      </div>
    </header>
  )
}

export function PublicFooter() {
  const col = 'flex flex-col gap-[10px] text-body-sm'
  const a = 'w-fit rounded-[6px] text-text-secondary hover:text-primary'
  const head = 'mb-xs font-heading text-label-md font-bold text-primary'
  return (
    <footer className="border-t border-outline bg-surface">
      <div className="mx-auto grid max-w-content grid-cols-2 gap-x-xl gap-y-2xl px-lg py-3xl sm:px-2xl md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="col-span-2 flex flex-col gap-md md:col-span-1">
          <Logo className="h-9 self-start" />
          <p className="max-w-[34ch] text-body-sm text-text-secondary">
            Recruiter-screened shortlists and short video pitches for hiring in India and the UAE.
          </p>
          <a
            href="mailto:beta@miyoglobal.com"
            className="w-fit text-label-md text-primary underline-offset-4 hover:underline"
          >
            beta@miyoglobal.com
          </a>
        </div>
        <nav aria-label="For employers" className={col}>
          <span className={head}>For employers</span>
          <Link href="/#sample-shortlist" className={a}>
            See a sample shortlist
          </Link>
          <Link href="/pricing" className={a}>
            Pricing
          </Link>
          <Link href="/login?next=/r/select" className={a}>
            Start a hiring brief
          </Link>
        </nav>
        <nav aria-label="For candidates" className={col}>
          <span className={head}>For candidates</span>
          <Link href="/#for-candidates" className={a}>
            How it works for you
          </Link>
          <Link href="/login?next=/c/pitch" className={a}>
            Record a pitch
          </Link>
        </nav>
        <nav aria-label="Legal" className={col}>
          <span className={head}>Legal</span>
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
      <div className="border-t border-outline">
        <p className="mx-auto max-w-content px-lg py-lg text-label-sm text-text-secondary sm:px-2xl">
          MIYO Global · Hyderabad and Ras Al Khaimah · Private beta. Sample accounts use fictional people and
          a simulated checkout; pilot invoices are paid by bank transfer and recorded by MIYO.
        </p>
      </div>
    </footer>
  )
}
