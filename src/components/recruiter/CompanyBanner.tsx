import { Banner } from '@/components/ui/Misc'
import { LinkButton } from '@/components/ui/Button'
import { flagSentence } from '@/lib/verification-rules'

export function CompanyBanner({
  status,
  flags,
  infoRequest,
  adminNote,
  hideAction,
}: {
  status: string
  flags?: string[]
  infoRequest?: string | null
  adminNote?: string | null
  hideAction?: boolean
}) {
  if (status === 'VERIFIED') return null
  if (status === 'UNVERIFIED' || status === 'PENDING')
    return (
      <Banner
        tone="info"
        action={
          !hideAction && (
            <LinkButton href="/r/company/verify" size="sm" variant="primary">
              Verify company
            </LinkButton>
          )
        }
      >
        Verify your company to publish roles and request matches.
      </Banner>
    )
  if (status === 'MANUAL_REVIEW' && infoRequest)
    return (
      <Banner
        tone="warning"
        title="The MIYO desk needs more information"
        action={
          !hideAction && (
            <LinkButton href="/r/company/verify" size="sm" variant="primary">
              Reply
            </LinkButton>
          )
        }
      >
        &ldquo;{infoRequest}&rdquo;
      </Banner>
    )
  if (status === 'MANUAL_REVIEW')
    return (
      <Banner tone="warning" title="A MIYO reviewer is checking your registration">
        {(flags ?? []).map(flagSentence).join(' ') || 'Your score is below the automatic approval level.'}{' '}
        Expect an answer within one working day. You can draft roles; match requests open after approval.
      </Banner>
    )
  if (status === 'REJECTED')
    return (
      <Banner tone="danger" title="Verification not approved">
        {adminNote ? <>&ldquo;{adminNote}&rdquo; </> : null}Write to beta@miyoglobal.com if you think this is
        wrong.
      </Banner>
    )
  return null
}
