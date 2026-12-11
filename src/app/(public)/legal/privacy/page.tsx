import { PublicHeader } from '@/components/shell/PublicShell'

export const metadata = { title: 'Privacy' }

export default function Page() {
  return (
    <>
      <PublicHeader />
      <main id="main" className="mx-auto max-w-content px-4 pt-12 sm:px-6">
        <h1 className="font-headline text-display-md-mobile text-primary sm:text-display-lg">Privacy</h1>
        <p className="mt-2 text-body-sm text-text-secondary">
          Beta version, 10 Dec 2026. Placeholder text until counsel signs off.
        </p>
        <div className="mt-8 space-y-8">
          <section key="0">
            <h2 className="font-headline text-headline-md text-primary">What we collect</h2>
            <p className="mt-2 max-w-prose text-body-md text-on-surface">
              Your name, email, the profile you write, your pitch video and transcript, assessment answers and
              scores, and messages you send in matches. Companies give us their registration numbers so we can
              verify them.
            </p>
          </section>
          <section key="1">
            <h2 className="font-headline text-headline-md text-primary">Who sees it</h2>
            <p className="mt-2 max-w-prose text-body-md text-on-surface">
              Before you accept a match, companies see your first name and last initial, your pitch, skills,
              published scores and employer descriptors. After you accept, that company also sees your full
              name, email, phone, LinkedIn and resume.
            </p>
          </section>
          <section key="2">
            <h2 className="font-headline text-headline-md text-primary">How long we keep it</h2>
            <p className="mt-2 max-w-prose text-body-md text-on-surface">
              Pitches and profiles stay until you delete your account. Assessment scores expire after 12
              months. You can download all your data from Settings.
            </p>
          </section>
          <section key="3">
            <h2 className="font-headline text-headline-md text-primary">This beta</h2>
            <p className="mt-2 max-w-prose text-body-md text-on-surface">
              This build runs on sample data. Email addresses use the .example domain and no message leaves
              the app.
            </p>
          </section>
        </div>
      </main>
    </>
  )
}
