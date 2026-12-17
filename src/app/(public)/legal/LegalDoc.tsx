import { StatusChip } from '@/components/ui/Chips'

export type LegalSection = { id: string; title: string; body: React.ReactNode }

const VERSION = '17 Dec 2026'

/** One legal document: a narrow reading column with on-page contents, version date and draft status. */
export function LegalDoc({
  title,
  intro,
  aside,
  sections,
}: {
  title: string
  intro?: React.ReactNode
  aside?: React.ReactNode
  sections: LegalSection[]
}) {
  return (
    <div className="grid gap-xl lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-3xl">
      <nav aria-label="On this page" className="lg:sticky lg:top-[108px] lg:self-start">
        <p className="text-label-sm text-text-secondary">On this page</p>
        <ol className="mt-sm grid grid-cols-2 gap-x-md lg:flex lg:flex-col lg:border-l lg:border-outline">
          {sections.map((s) => (
            <li key={s.id}>
              <a
                href={`#${s.id}`}
                className="flex min-h-[40px] items-center text-primary lg:-ml-px lg:border-l-2 lg:border-transparent lg:pl-md lg:text-on-surface text-label-md hover:border-primary hover:text-primary"
              >
                {s.title}
              </a>
            </li>
          ))}
        </ol>
        {aside && <div className="mt-xl">{aside}</div>}
      </nav>
      <main id="main" className="min-w-0 max-w-reading">
        <div className="flex flex-wrap items-center gap-sm">
          <StatusChip tone="warning">Draft</StatusChip>
          <span className="text-label-sm text-text-secondary">Version {VERSION}</span>
        </div>
        <h1 className="mt-md font-heading text-h1 text-primary">{title}</h1>
        <p className="mt-sm text-body-sm text-text-secondary">
          Draft for the paid pilot, {VERSION}. Not yet reviewed by counsel; not final.
        </p>
        {intro && <div className="mt-xl">{intro}</div>}
        <div className="mt-2xl flex flex-col divide-y divide-outline border-t border-outline">
          {sections.map((s) => (
            <section
              key={s.id}
              id={s.id}
              aria-labelledby={`${s.id}-title`}
              className="scroll-mt-[108px] py-xl"
            >
              <h2 id={`${s.id}-title`} className="font-heading text-h2 text-primary">
                {s.title}
              </h2>
              <div className="mt-sm flex flex-col gap-md text-body-md text-on-surface">{s.body}</div>
            </section>
          ))}
        </div>
      </main>
    </div>
  )
}
