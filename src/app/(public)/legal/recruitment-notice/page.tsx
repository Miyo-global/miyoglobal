import { LegalDoc } from '../LegalDoc'

export const metadata = { title: 'Recruitment notice' }

export default function Page() {
  return (
    <LegalDoc
      title="Recruitment notice"
      sections={[
        {
          id: 'who',
          title: 'Who runs MIYO',
          body: (
            <p>
              MIYO is run by MIYO Global, a staffing company with desks in Hyderabad and Ras Al Khaimah. Our
              recruiters review pitches, verify companies and run MIYO Select.
            </p>
          ),
        },
        {
          id: 'candidate-rights',
          title: 'Your rights as a candidate',
          body: (
            <>
              <div>
                <h3 className="text-h3 text-primary">AI in assessments</h3>
                <p className="mt-xs">
                  Exams and the AI interview are scored by AI from your answers. AI never rejects anyone. You
                  choose whether to show a score, and you can ask a MIYO recruiter to review it.
                </p>
              </div>
              <div>
                <h3 className="text-h3 text-primary">No fees from candidates</h3>
                <p className="mt-xs">
                  MIYO never charges candidates. If anyone asks you for money or for documents such as your
                  passport before an interview, report them from the chat.
                </p>
              </div>
            </>
          ),
        },
        {
          id: 'employer-duties',
          title: 'What employers must do',
          body: (
            <p>
              Companies must hire for themselves or disclose staffing assignments, keep candidate data
              confidential, and reply to accepted matches. Repeated reports can lead to verification being
              revoked. (From the Terms.)
            </p>
          ),
        },
        {
          id: 'contact',
          title: 'Contact',
          body: (
            <p>
              To report a company, use Report in the chat. For anything else, write to{' '}
              <a
                href="mailto:beta@miyoglobal.com"
                className="font-semibold text-primary underline underline-offset-4"
              >
                beta@miyoglobal.com
              </a>
              .
            </p>
          ),
        },
      ]}
    />
  )
}
