import { noticeLabel, rolesSeen, screenOf, WORK_MODE_OPTIONS, type Answers } from './answers'

export function Brief({
  a,
  screen,
  reached,
  onEdit,
}: {
  a: Answers
  screen: number
  reached: number
  onEdit: (screen: number) => void
}) {
  const last = a.lastName.trim()[0]
  const years = a.yearsExperience.trim()
  const rows: [string, string, string][] = [
    ['firstName', 'Name', a.firstName.trim() && last ? `${a.firstName.trim()} ${last}.` : ''],
    ['currentTitle', 'Title', a.currentTitle.trim()],
    ['yearsExperience', 'Experience', years && `${years} ${years === '1' ? 'year' : 'years'}`],
    ['city', 'City', a.city.trim()],
    ['skills', 'Skills', a.skills.map((s) => s.name).join(', ')],
    ['payAmount', 'Pay', 'Shown as a band until you accept a match'],
    ['noticePeriodDays', 'Notice', a.noticePeriodDays === '' ? '' : noticeLabel(Number(a.noticePeriodDays))],
    [
      'workModes',
      'Work modes',
      WORK_MODE_OPTIONS.filter((m) => a.workModes.includes(m.value))
        .map((m) => m.label)
        .join(', '),
    ],
  ]
  const seen = rolesSeen(a)
  return (
    <>
      <dl className="divide-y divide-outline">
        {rows.map(([field, label, value]) => {
          const at = screenOf(field)
          return (
            <div
              key={field}
              className="grid min-h-14 grid-cols-[minmax(0,1fr)_auto] content-center items-center gap-x-3 py-1.5"
            >
              <dt className="text-body-sm text-text-secondary">{label}</dt>
              <dd className="col-start-1 break-words text-body-sm font-medium text-on-surface">
                {value || <span className="font-normal text-text-secondary">Not answered yet</span>}
              </dd>
              {at !== screen && at <= reached && (
                <dd className="col-start-2 row-span-2 row-start-1">
                  <button
                    type="button"
                    className="-mr-2 h-11 rounded-[10px] px-2 text-body-sm font-medium text-primary underline-offset-2 hover:underline"
                    aria-label={`Edit ${label.toLowerCase()}`}
                    onClick={() => onEdit(at)}
                  >
                    Edit
                  </button>
                </dd>
              )}
            </div>
          )
        })}
      </dl>
      <div className="mt-4 space-y-3 border-t border-outline pt-4 text-body-sm text-text-secondary">
        <p>
          <span className="font-medium text-on-surface">Which roles you see: </span>
          {seen
            ? `roles in ${seen}, plus remote roles from anywhere.`
            : 'set by your country and where you are open to work. Remote roles always appear.'}
        </p>
        <p>
          <span className="font-medium text-on-surface">What only changes the order: </span>
          skills, city, pay, notice and work modes.
        </p>
      </div>
    </>
  )
}
