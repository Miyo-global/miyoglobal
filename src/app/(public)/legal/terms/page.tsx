export const metadata = { title: 'Terms' }

export default function Page() {
  return (
    <>
      <main id="main">
        <h1 className="font-headline text-headline-lg text-primary">Terms</h1>
        <p className="mt-2 text-body-sm text-text-secondary">
          Draft for the paid pilot, 17 Dec 2026. Not yet reviewed by counsel; not final.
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
              Subscription prices in the sample workspace are a test and take no real money. In the pilot,
              MIYO Select is a one-time fee per role, plus tax where it applies, agreed before any work
              starts. We send an invoice; you pay by bank transfer quoting its number. The delivery period
              starts when the payment reaches us. If we miss the agreed shortlist, the remedy shown when you
              approved the order applies. Refunds go back to the account that paid. [Counsel: confirm seller
              entity, tax treatment, liability cap, governing law and dispute forum.]
            </p>
          </section>
        </div>
      </main>
    </>
  )
}
