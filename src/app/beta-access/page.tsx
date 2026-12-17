import { Logo } from '@/components/shell/Wordmark'
import { Portrait } from '@/components/domain/Portrait'
import { Button } from '@/components/ui/Button'
import { Banner } from '@/components/ui/Misc'
import { ArrowRight } from '@/components/icons'

export const metadata = { title: 'Private beta', robots: { index: false, follow: false } }

export default async function BetaAccess({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; e?: string }>
}) {
  const sp = await searchParams
  const next = sp.next && /^\/(?![/\\])/.test(sp.next) && !/[\\\s]/.test(sp.next) ? sp.next : '/'
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      {/* The proposition. One fictional sample portrait (a public static file), nothing from behind the gate. */}
      <section
        aria-label="MIYO Select"
        className="on-navy hidden flex-col justify-center gap-xl bg-primary px-[8%] py-3xl text-on-primary lg:flex xl:px-[12%]"
      >
        <p className="font-heading text-display-md text-on-primary">Your next shortlist starts here.</p>
        <p className="max-w-[30rem] text-body-lg text-navy-100">
          Give us one role. Within seven days our recruiters introduce 3–5 people they have screened and who
          want to meet you.
        </p>
        <figure className="relative isolate h-[clamp(225px,36vh,360px)] w-full max-w-[440px] overflow-hidden rounded-2xl">
          <Portrait
            src="/samples/p12.jpg"
            size={560}
            sizes="440px"
            className="absolute inset-0 -z-10 size-full object-[50%_30%]"
          />
          <figcaption className="absolute inset-x-0 bottom-0 bg-deep-navy/55 px-lg py-md">
            <span className="block font-heading text-title-lg">Harini K.</span>
            <span className="block text-label-sm text-navy-100">Frontend Engineer · Sample pitch</span>
          </figcaption>
        </figure>
        <p className="text-label-sm text-navy-100">Fictional person, AI-generated portrait.</p>
      </section>

      <main
        id="main"
        className="flex flex-col justify-center gap-xl bg-surface-card px-lg py-2xl sm:px-[12%] lg:px-[14%]"
      >
        <Logo className="h-10 self-start" />
        <div>
          <h1 className="font-heading text-h1 text-primary">Private beta</h1>
          <p className="mt-sm text-body-md text-text-secondary">
            MIYO Select introduces you to 3–5 screened candidates in seven days. Use your invitation to
            continue.
          </p>
        </div>
        <form method="post" action="/api/beta-access" className="flex flex-col gap-lg">
          {sp.e && (
            <Banner tone="danger">
              <span id="code-error">
                {sp.e === 'rate'
                  ? 'Too many tries. Wait a minute and try again.'
                  : 'That code is not right. Check it and try again.'}
              </span>
            </Banner>
          )}
          <input type="hidden" name="next" value={next} />
          <label className="flex flex-col gap-sm text-label-md text-on-surface">
            Access code
            <input
              name="code"
              type="password"
              autoComplete="off"
              required
              aria-invalid={sp.e ? true : undefined}
              aria-describedby={sp.e ? 'code-error' : undefined}
              className="min-h-[48px] rounded-md border border-field bg-surface-card px-md text-base font-normal text-on-surface aria-[invalid=true]:border-danger"
            />
          </label>
          <Button type="submit" variant="accent" size="lg" full>
            Continue
            <ArrowRight aria-hidden />
          </Button>
        </form>
        <p className="text-body-sm text-text-secondary">
          No code? Write to{' '}
          <a
            href="mailto:beta@miyoglobal.com"
            className="font-semibold text-primary underline underline-offset-4"
          >
            beta@miyoglobal.com
          </a>{' '}
          and the MIYO team will send one.
        </p>
      </main>
    </div>
  )
}
