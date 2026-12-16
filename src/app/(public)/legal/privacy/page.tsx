export const metadata = { title: 'Privacy' }

export default function Page() {
  return (
    <>
      <main id="main">
        <h1 className="font-headline text-headline-lg text-primary">Privacy</h1>
        <p className="mt-2 text-body-sm text-text-secondary">
          Beta version, 16 Dec 2026. Placeholder text until counsel signs off.
        </p>
        <div className="mt-xl flex flex-col gap-lg">
          <section key="0">
            <h2 className="font-title text-title-md font-semibold text-on-surface">What we collect</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              Your name, email, the profile you write, your pitch video and transcript, assessment answers and
              scores, and messages you send in matches. Companies give us their registration numbers so we can
              verify them.
            </p>
          </section>
          <section key="1">
            <h2 className="font-title text-title-md font-semibold text-on-surface">Who sees it</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              Before you agree to an introduction, companies see your first name and last initial, your pitch,
              skills, published scores and a general description of your employer. Your face and voice are in
              the pitch, so someone who knows you may recognise you. After you agree, that company also sees
              your full name, email, phone, LinkedIn and résumé. If you withdraw, their access stops, but they
              may have saved what they saw.
            </p>
          </section>
          <section key="2">
            <h2 className="font-title text-title-md font-semibold text-on-surface">How long we keep it</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              Closing your account takes you out of every deck at once and ends your access. It hides your
              records; it does not erase them. The team removes them by hand when you ask. Assessment scores
              stop showing after 12 months. You can download your data from Settings.
            </p>
          </section>
          <section key="3">
            <h2 className="font-title text-title-md font-semibold text-on-surface">This beta</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              Every candidate, company and payment in the sample workspaces is fictional, and the portraits
              are AI-generated. Messages there never leave the app. If you open a personal account we keep
              your name, email, a scrambled password and, if you connect Google or X, the account number they
              give us. We do not keep their access tokens or your profile picture.
            </p>
          </section>
        </div>
      </main>
    </>
  )
}
