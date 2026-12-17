import { LegalDoc } from '../LegalDoc'

export const metadata = { title: 'Terms' }

const SUMMARY = [
  'MIYO Select is a one-time fee per role, plus tax where it applies, agreed before any work starts.',
  'You pay our invoice by bank transfer. The delivery period starts when the payment reaches us.',
  'If we miss the agreed shortlist, the remedy shown when you approved the order applies.',
  'Prices in the sample workspace are a test and take no real money. Candidates never pay.',
]

export default function Page() {
  return (
    <LegalDoc
      title="Terms"
      intro={
        <div className="rounded-xl border border-outline bg-surface p-lg sm:p-xl">
          <h2 className="font-heading text-title-md text-primary">In short</h2>
          <ul className="mt-sm flex list-disc flex-col gap-xs pl-lg text-body-md text-on-surface">
            {SUMMARY.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
          <p className="mt-md text-body-sm text-text-secondary">
            This summary helps you find your way. The sections below are the draft terms.
          </p>
        </div>
      }
      sections={[
        {
          id: 'beta',
          title: 'Using the beta',
          body: (
            <p>
              The MIYO beta is a test of the product with sample data. Features, prices and limits may change
              before launch.
            </p>
          ),
        },
        {
          id: 'companies',
          title: 'Companies',
          body: (
            <p>
              Companies must hire for themselves or disclose staffing assignments, keep candidate data
              confidential, and reply to accepted matches. Repeated reports can lead to verification being
              revoked.
            </p>
          ),
        },
        {
          id: 'candidates',
          title: 'Candidates',
          body: (
            <p>
              Candidates must record their own pitch, answer assessments without help, and tell the truth
              about pay and notice. MIYO is always free for candidates.
            </p>
          ),
        },
        {
          id: 'select-pricing',
          title: 'MIYO Select and pricing',
          body: (
            <p>
              Subscription prices in the sample workspace are a test and take no real money. In the pilot,
              MIYO Select is a one-time fee per role, plus tax where it applies, agreed before any work
              starts.
            </p>
          ),
        },
        {
          id: 'payment',
          title: 'Payment',
          body: (
            <p>
              We send an invoice; you pay by bank transfer quoting its number. The delivery period starts when
              the payment reaches us.
            </p>
          ),
        },
        {
          id: 'cancellation',
          title: 'Cancellation',
          body: (
            <p className="text-text-secondary">
              [Counsel: confirm cancellation terms for MIYO Select orders.]
            </p>
          ),
        },
        {
          id: 'refunds',
          title: 'Shortfall and refunds',
          body: (
            <p>
              If we miss the agreed shortlist, the remedy shown when you approved the order applies. Refunds
              go back to the account that paid. [Counsel: confirm seller entity, tax treatment, liability cap,
              governing law and dispute forum.]
            </p>
          ),
        },
      ]}
    />
  )
}
