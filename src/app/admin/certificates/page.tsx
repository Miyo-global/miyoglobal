import { pageUser } from '@/server/auth/session'
import { db } from '@/server/db'
import { storage } from '@/server/adapters/storage'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { ActionButton } from '@/components/admin/ActionButton'
import { formatDate } from '@/lib/dates'

export const metadata = { title: 'Certificates' }

export default async function Certificates() {
  // Every desk page checks for itself: layouts do not run again on client navigation.
  await pageUser('ADMIN')
  const rows = await db.certificate.findMany({
    where: { status: 'PENDING' },
    include: { candidate: true },
    orderBy: { createdAt: 'asc' },
  })
  const skills = Object.fromEntries((await db.skill.findMany()).map((s) => [s.id, s.name]))
  return (
    <div className="flex flex-col gap-xl">
      <PageHeader title="Candidate certificate review">
        Check the issuing authority, skill and issue date before awarding a verified credential badge.
      </PageHeader>
      <Table label="Certificates">
        <thead>
          <tr>
            <Th>Candidate</Th>
            <Th>Certificate &amp; issuer</Th>
            <Th>Skill</Th>
            <Th>Issued</Th>
            <Th>File</Th>
            <Th num>Decision</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <Tr key={c.id}>
              <Td>
                <span className="font-semibold text-on-surface">
                  {c.candidate.firstName} {c.candidate.lastName}
                </span>
              </Td>
              <Td>
                {c.name} · {c.issuer}
              </Td>
              <Td>{c.skillId ? skills[c.skillId] : '-'}</Td>
              <Td>
                <span className="font-mono text-mono-sm">{formatDate(c.issuedOn)}</span>
              </Td>
              <Td>
                {c.fileKey ? (
                  <a className="text-primary underline" href={storage.getSignedUrl(c.fileKey)}>
                    Open
                  </a>
                ) : (
                  'None'
                )}
              </Td>
              <Td num>
                <div className="flex justify-end gap-sm">
                  <ActionButton
                    url={`/api/admin/certificates/${c.id}/decide`}
                    label="Reject"
                    variant="danger"
                    body={{ decision: 'REJECTED' }}
                    noteField="note"
                    noteLabel="Reason for the candidate"
                    done="Certificate rejected."
                  />
                  <ActionButton
                    url={`/api/admin/certificates/${c.id}/decide`}
                    label="Verify"
                    variant="primary"
                    body={{ decision: 'VERIFIED' }}
                    done="Certificate verified."
                  />
                </div>
              </Td>
            </Tr>
          ))}
          {!rows.length && <TableEmpty cols={6}>No certificates waiting.</TableEmpty>}
        </tbody>
      </Table>
    </div>
  )
}
