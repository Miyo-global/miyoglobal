export const metadata = { title: 'Terms' }

export default function Page() {
  return (
    <>
      <main id="main">
        <h1 className="font-headline text-headline-lg text-primary">Terms</h1>
        <p className="mt-2 text-body-sm text-text-secondary">
          Beta version, 10 Dec 2026. Placeholder text until counsel signs off.
        </p>
        <div className="mt-xl flex flex-col gap-lg">
          <section key="0">
            <h2 className="font-title text-title-md font-semibold text-on-surface">Using the beta</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              The MIYO beta is a test of the product with sample data. Features, prices and limits may change
              before launch.
            </p>
          </section>
          <section key="1">
            <h2 className="font-title text-title-md font-semibold text-on-surface">Companies</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              Companies must hire for themselves or disclose staffing assignments, keep candidate data
              confidential, and reply to accepted matches. Repeated reports can lead to verification being
              revoked.
            </p>
          </section>
          <section key="2">
            <h2 className="font-title text-title-md font-semibold text-on-surface">Candidates</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              Candidates must record their own pitch, answer assessments without help, and tell the truth
              about pay and notice. MIYO is always free for candidates.
            </p>
          </section>
          <section key="3">
            <h2 className="font-title text-title-md font-semibold text-on-surface">Payments</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              Prices are per month plus GST or VAT. The beta checkout is a test and takes no real money.
            </p>
          </section>
        </div>
      </main>
    </>
  )
}
