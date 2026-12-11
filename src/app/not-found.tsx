import { Wordmark } from '@/components/shell/Wordmark'
import { LinkButton } from '@/components/ui/Button'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-[70vh] max-w-candidate flex-col justify-center px-4">
      <Wordmark />
      <h1 className="mt-10 font-headline text-headline-lg-mobile text-primary sm:text-headline-lg">
        This page does not exist
      </h1>
      <p className="mt-3 text-body-md text-on-surface">
        The link may be old, or the page moved. Check the address, or go back to the start.
      </p>
      <div className="mt-6">
        <LinkButton href="/" variant="primary">
          Go to the start
        </LinkButton>
      </div>
    </main>
  )
}
