import { PublicHeader } from '@/components/shell/PublicShell'

export const metadata = { title: 'Terms' }

export default function Page() {
  return (
    <>
      <PublicHeader />
      <main id="main" className="mx-auto max-w-content px-4 pt-12 sm:px-6">
        <h1 className="font-headline text-display-md-mobile text-primary sm:text-display-lg">Terms</h1>
        <p className="mt-2 text-body-sm text-text-secondary">
          Beta version, 10 Dec 2026. Placeholder text until counsel signs off.
        </p>
        <div className="mt-8 space-y-8">
          <section key="0">
            <h2 className="font-headline text-headline-md text-primary">Using the beta</h2>
            <p className="mt-2 max-w-prose text-body-md text-on-surface">
              The MIYO beta is a test of the product with sample data. Features, prices and limits may change
              before launch.
            </p>
          </section>
          <section key="1">
            <h2 className="font-headline text-headline-md text-primary">Companies</h2>
            <p className="mt-2 max-w-prose text-body-md text-on-surface">
              Companies must hire for themselves or disclose staffing assignments, keep candidate data
              confidential, and reply to accepted matches. Repeated reports can lead to verification being
              revoked.
            </p>
          </section>
          <section key="2">
            <h2 className="font-headline text-headline-md text-primary">Candidates</h2>
            <p className="mt-2 max-w-prose text-body-md text-on-surface">
              Candidates must record their own pitch, answer assessments without help, and tell the truth
              about pay and notice. MIYO is always free for candidates.
            </p>
          </section>
          <section key="3">
            <h2 className="font-headline text-headline-md text-primary">Payments</h2>
            <p className="mt-2 max-w-prose text-body-md text-on-surface">
              Prices are per month plus GST or VAT. The beta checkout is a test and takes no real money.
            </p>
          </section>
        </div>
      </main>
    </>
  )
}
