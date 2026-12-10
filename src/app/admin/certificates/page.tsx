import { db } from '@/server/db'
import { storage } from '@/server/adapters/storage'
import { PageHeader } from '@/components/ui/Misc'
import { Table, Th, Td, Tr, TableEmpty } from '@/components/ui/Table'
import { ActionButton } from '@/components/admin/ActionButton'
import { formatDate } from '@/lib/dates'

export const metadata = { title: 'Certificates' }

export default async function Certificates() {
  const rows = await db.certificate.findMany({
    where: { status: 'PENDING' },
    include: { candidate: true },
    orderBy: { createdAt: 'asc' },
  })
  const skills = Object.fromEntries((await db.skill.findMany()).map((s) => [s.id, s.name]))
  return (
    <div>
      <PageHeader title="Certificates to check" kicker="Queue" />
      <Table label="Certificates">
        <thead>
          <tr>
            <Th>Candidate</Th>
            <Th>Certificate</Th>
            <Th>Issuer</Th>
            <Th>Issued</Th>
            <Th>Skill</Th>
            <Th>File</Th>
            <Th>
              <span className="sr-only">Actions</span>
            </Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((c) => (
            <Tr key={c.id}>
              <Td>
                {c.candidate.firstName} {c.candidate.lastName}
              </Td>
              <Td>{c.name}</Td>
              <Td>{c.issuer}</Td>
              <Td>{formatDate(c.issuedOn)}</Td>
              <Td>{c.skillId ? skills[c.skillId] : '-'}</Td>
              <Td>
                {c.fileKey ? (
                  <a className="text-navy-600 underline" href={storage.getSignedUrl(c.fileKey)}>
                    Open
                  </a>
                ) : (
                  'None'
                )}
              </Td>
              <Td>
                <div className="flex gap-2">
                  <ActionButton
                    url={`/api/admin/certificates/${c.id}/decide`}
                    label="Verify"
                    variant="primary"
                    body={{ decision: 'VERIFIED' }}
                    done="Certificate verified."
                  />
                  <ActionButton
                    url={`/api/admin/certificates/${c.id}/decide`}
                    label="Reject"
                    variant="danger"
                    body={{ decision: 'REJECTED' }}
                    noteField="note"
                    noteLabel="Reason for the candidate"
                    done="Certificate rejected."
                  />
                </div>
              </Td>
            </Tr>
          ))}
          {!rows.length && <TableEmpty cols={7}>No certificates waiting.</TableEmpty>}
        </tbody>
      </Table>
    </div>
  )
}
