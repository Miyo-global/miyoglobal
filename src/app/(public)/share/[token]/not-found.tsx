import { Link as LinkIcon } from '@/components/icons'
import { ShareFrame, ShareState } from './ShareFrame'

/** An unknown share token keeps its 404 status but still says what to do next. */
export default function ShareNotFound() {
  return (
    <ShareFrame>
      <ShareState icon={LinkIcon} tone="neutral" title="We could not find this share link">
        Check that the whole link was copied. If it still does not open, ask the person who sent it for a new
        one.
      </ShareState>
    </ShareFrame>
  )
}
