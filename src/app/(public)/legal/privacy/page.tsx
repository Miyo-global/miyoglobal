export const metadata = { title: 'Privacy' }

export default function Page() {
  return (
    <>
      <main id="main">
        <h1 className="font-headline text-headline-lg text-primary">Privacy</h1>
        <p className="mt-2 text-body-sm text-text-secondary">
          Draft for the paid pilot, 17 Dec 2026. Not yet reviewed by counsel; not final.
        </p>
        <div className="mt-xl flex flex-col gap-lg">
          <section key="0">
            <h2 className="font-title text-title-md font-semibold text-on-surface">What we collect</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              Your name, email, phone, the profile you write, your résumé, photo, portfolio link, your pitch
              video and transcript, and messages you send in matches. Companies give us their registration
              numbers and the documents we ask for to verify them, and billing details for invoices.
            </p>
          </section>
          <section key="1">
            <h2 className="font-title text-title-md font-semibold text-on-surface">Who sees it</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              Before you agree to an introduction, companies see your first name and last initial, your pitch,
              skills, published scores and a general description of your employer. Your face and voice are in
              the pitch, so someone who knows you may recognise you. After you agree, that company also sees
              your full name, email, phone, LinkedIn and résumé. If you withdraw, their access stops, but they
              may have saved what they saw. You can choose text-first review: companies then see your words but
              never your photo or video. Every file is checked against your current choices each time it is
              opened, so a withdrawn permission takes effect at once.
            </p>
          </section>
          <section key="2">
            <h2 className="font-title text-title-md font-semibold text-on-surface">How long we keep it</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              Closing your account takes you out of every deck at once, ends your access and records an
              erasure request. Until the team completes it your records are hidden, not deleted. Completing it
              overwrites your name and contact details, deletes your résumé, photo and videos, and removes your
              sign-in. We keep invoices, payment and refund records and our audit log, because tax law and
              disputes need them, linked to an anonymous record. Assessment scores stop showing after 12
              months. You can download your data from Settings. [Counsel: confirm erasure deadline, retention
              periods per record type, legal bases under the DPDP Act 2023 and UAE PDPL, and the grievance
              officer.]
            </p>
          </section>
          <section key="3">
            <h2 className="font-title text-title-md font-semibold text-on-surface">This beta</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              Every candidate, company and payment in the sample workspaces is fictional, and the portraits
              are AI-generated. Messages there never leave the app. If you open a personal account we keep
              your name, email, a scrambled password and, if you connect Google or X, the account number they
              give us. We do not keep their access tokens or your profile picture. We send account and service
              emails through our email provider (ZeptoMail); we do not send marketing email.
            </p>
          </section>
        </div>
      </main>
    </>
  )
}
