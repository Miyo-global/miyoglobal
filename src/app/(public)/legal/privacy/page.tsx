import { LinkButton } from '@/components/ui/Button'
import { LegalDoc } from '../LegalDoc'

export const metadata = { title: 'Privacy' }

export default function Page() {
  return (
    <LegalDoc
      title="Privacy"
      aside={
        <div className="rounded-xl border border-outline bg-surface-card p-lg">
          <p className="font-heading text-title-md text-primary">Your data controls</p>
          <p className="mt-xs text-body-sm text-text-secondary">
            Download your data or close your account from Settings.
          </p>
          <LinkButton href="/c/settings" variant="secondary" size="sm" className="mt-md">
            Open Settings
          </LinkButton>
        </div>
      }
      sections={[
        {
          id: 'collect',
          title: 'What we collect',
          body: (
            <p>
              Your name, email, phone, the profile you write, your résumé, photo, portfolio link, your pitch
              video and transcript, and messages you send in matches. Companies give us their registration
              numbers and the documents we ask for to verify them, and billing details for invoices.
            </p>
          ),
        },
        {
          id: 'who-sees',
          title: 'Who sees it',
          body: (
            <p>
              Before you agree to an introduction, companies see your first name and last initial, your pitch,
              skills, published scores and a general description of your employer. Your face and voice are in
              the pitch, so someone who knows you may recognise you. After you agree, that company also sees
              your full name, email, phone, LinkedIn and résumé. If you withdraw, their access stops, but they
              may have saved what they saw. You can choose text-first review: companies then see your words
              but never your photo or video. Every file is checked against your current choices each time it
              is opened, so a withdrawn permission takes effect at once.
            </p>
          ),
        },
        {
          id: 'keep',
          title: 'How long we keep it',
          body: (
            <p>
              Closing your account takes you out of every deck at once, ends your access and records an
              erasure request. Until the team completes it your records are hidden, not deleted. Completing it
              overwrites your name and contact details, deletes your résumé, photo and videos, and removes
              your sign-in. We keep invoices, payment and refund records and our audit log, because tax law
              and disputes need them, linked to an anonymous record. Assessment scores stop showing after 12
              months. You can download your data from Settings. [Counsel: confirm erasure deadline, retention
              periods per record type, legal bases under the DPDP Act 2023 and UAE PDPL, and the grievance
              officer.]
            </p>
          ),
        },
        {
          id: 'beta',
          title: 'This beta',
          body: (
            <p>
              Every candidate, company and payment in the sample workspaces is fictional, and the portraits
              are AI-generated. Messages there never leave the app. If you open a personal account we keep
              your name, email, a scrambled password and, if you connect Google or X, the account number they
              give us. We do not keep their access tokens or your profile picture. We send account and service
              emails through our email provider (ZeptoMail); we do not send marketing email.
            </p>
          ),
        },
      ]}
    />
  )
}
