export const metadata = { title: 'Privacy' }

export default function Page() {
  return (
    <>
      <main id="main">
        <h1 className="font-headline text-headline-lg text-primary">Privacy</h1>
        <p className="mt-2 text-body-sm text-text-secondary">
          Beta version, 10 Dec 2026. Placeholder text until counsel signs off.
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
              Before you accept a match, companies see your first name and last initial, your pitch, skills,
              published scores and employer descriptors. After you accept, that company also sees your full
              name, email, phone, LinkedIn and resume.
            </p>
          </section>
          <section key="2">
            <h2 className="font-title text-title-md font-semibold text-on-surface">How long we keep it</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              Pitches and profiles stay until you delete your account. Assessment scores expire after 12
              months. You can download all your data from Settings.
            </p>
          </section>
          <section key="3">
            <h2 className="font-title text-title-md font-semibold text-on-surface">This beta</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              This build runs on sample data. Email addresses use the .example domain and no message leaves
              the app.
            </p>
          </section>
        </div>
      </main>
    </>
  )
}
