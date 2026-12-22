import Link from 'next/link'
import { Check } from '@/components/icons'
import { roleFit, type RoleFitYou } from '@/lib/role-fit'
import type { RoleCardView } from '@/lib/views'

/** Everything the company wrote about the role, each list under its own heading. */
export function RoleDetails({ role }: { role: RoleCardView }) {
  const lists: [string, string[]][] = [
    ['What the job involves', role.responsibilities],
    ['Must-haves', role.mustHaves],
    ['Nice-to-haves', role.niceToHaves],
  ]
  const shown = lists.filter(([, items]) => items.length > 0)
  if (!shown.length) return null
  return (
    <div className="flex flex-col gap-lg rounded-xl border border-outline bg-surface-card p-lg">
      {shown.map(([title, items]) => (
        <section key={title}>
          <h3 className="font-heading text-h3 text-primary">{title}</h3>
          <ul className="mt-sm list-disc space-y-xs pl-xl text-body-sm text-on-surface">
            {items.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

/** The candidate's own view of the fit: what lines up and what does not. */
export function RoleFit({ role, you }: { role: RoleCardView; you: RoleFitYou }) {
  return (
    <section
      aria-labelledby="role-fit"
      className="rounded-xl border border-outline bg-surface-card px-lg pb-sm pt-lg"
    >
      <h3 id="role-fit" className="font-heading text-h3 text-primary">
        How this compares with your profile
      </h3>
      <ul className="mt-sm space-y-sm text-body-sm text-on-surface">
        {roleFit(role, you).map((r) => (
          <li key={r.text} className="flex items-start gap-sm">
            {r.ok ? (
              <Check size={18} strokeWidth={2} className="mt-[2px] shrink-0 text-success" aria-hidden />
            ) : (
              <span className="mx-xs mt-[10px] h-0.5 w-2.5 shrink-0 bg-field" aria-hidden />
            )}
            <span>
              <span className="sr-only">{r.ok ? 'Match: ' : 'Gap: '}</span>
              {r.text}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-md text-body-sm text-text-secondary">
        Country and where you&apos;re open to work decide which roles you see; remote roles always show. The
        rest only changes their order.
      </p>
      <Link
        href="/c/profile"
        className="inline-flex min-h-[44px] items-center text-label-md text-primary underline underline-offset-2"
      >
        Change what you&apos;re matched on
      </Link>
    </section>
  )
}
