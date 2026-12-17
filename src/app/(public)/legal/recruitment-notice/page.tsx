export const metadata = { title: 'Recruitment notice' }

export default function Page() {
  return (
    <>
      <main id="main">
        <h1 className="font-headline text-headline-lg text-primary">Recruitment notice</h1>
        <p className="mt-2 text-body-sm text-text-secondary">
          Draft for the paid pilot, 17 Dec 2026. Not yet reviewed by counsel; not final.
        </p>
        <div className="mt-xl flex flex-col gap-lg">
          <section key="0">
            <h2 className="font-title text-title-md font-semibold text-on-surface">Who runs MIYO</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              MIYO is run by MIYO Global, a staffing company with desks in Hyderabad and Ras Al Khaimah. Our
              recruiters review pitches, verify companies and run MIYO Select.
            </p>
          </section>
          <section key="1">
            <h2 className="font-title text-title-md font-semibold text-on-surface">AI in assessments</h2>
            <p className="mt-xs text-body-md text-text-secondary">
              Exams and the AI interview are scored by AI from your answers. AI never rejects anyone. You
              choose whether to show a score, and you can ask a MIYO recruiter to review it.
            </p>
          </section>
          <section key="2">
            <h2 className="font-title text-title-md font-semibold text-on-surface">
              No fees from candidates
            </h2>
            <p className="mt-xs text-body-md text-text-secondary">
              MIYO never charges candidates. If anyone asks you for money or for documents such as your
              passport before an interview, report them from the chat.
            </p>
          </section>
        </div>
      </main>
    </>
  )
}
