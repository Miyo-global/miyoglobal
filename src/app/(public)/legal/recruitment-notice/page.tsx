import { PublicHeader } from '@/components/shell/PublicShell'

export const metadata = { title: 'Recruitment notice' }

export default function Page() {
  return (
    <>
      <PublicHeader />
      <main id="main" className="mx-auto max-w-content px-4 pt-12 sm:px-6">
        <h1 className="font-headline text-display-md-mobile text-primary sm:text-display-lg">
          Recruitment notice
        </h1>
        <p className="mt-2 text-body-sm text-text-secondary">
          Beta version, 10 Dec 2026. Placeholder text until counsel signs off.
        </p>
        <div className="mt-8 space-y-8">
          <section key="0">
            <h2 className="font-headline text-headline-md text-primary">Who runs MIYO</h2>
            <p className="mt-2 max-w-prose text-body-md text-on-surface">
              MIYO is run by MIYO Global, a staffing company with desks in Hyderabad and Ras Al Khaimah. Our
              recruiters review pitches, verify companies and run MIYO Select.
            </p>
          </section>
          <section key="1">
            <h2 className="font-headline text-headline-md text-primary">AI in assessments</h2>
            <p className="mt-2 max-w-prose text-body-md text-on-surface">
              Exams and the AI interview are scored by AI from your answers. AI never rejects anyone. You
              choose whether to show a score, and you can ask a MIYO recruiter to review it.
            </p>
          </section>
          <section key="2">
            <h2 className="font-headline text-headline-md text-primary">No fees from candidates</h2>
            <p className="mt-2 max-w-prose text-body-md text-on-surface">
              MIYO never charges candidates. If anyone asks you for money or for documents such as your
              passport before an interview, report them from the chat.
            </p>
          </section>
        </div>
      </main>
    </>
  )
}
