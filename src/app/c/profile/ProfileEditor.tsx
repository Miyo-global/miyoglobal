'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import { Camera, ChevronDown, Eye, Lock, Pencil, Plus, Settings, Trash2, Video, X } from '@/components/icons'
import { PageTop } from '@/components/candidate/PageTop'
import { Button, LinkButton } from '@/components/ui/Button'
import { Chip, SkillBadge, StatusChip } from '@/components/ui/Chips'
import { Checkbox, CurrencyInput, Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Card, Meter, Monogram } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext, useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/cn'
import { NOTICE_OPTIONS, SKILL_LEVEL_LABEL } from '@/lib/types'

type Exp = {
  id: string
  kind: string
  org: string
  orgDescriptor: string
  title: string
  startDate: string
  endDate: string
  summary: string
}
type Skill = {
  skillId: string
  name: string
  hasExam: boolean
  level: number
  years: number
  verifiedBy: string
  examScore: number | null
}
type Data = {
  name: string
  visibility: string
  basics: {
    currentTitle: string
    city: string
    noticePeriodDays: number
    payAmount: number
    payCurrency: string
    workModes: string[]
  }
  headline: string
  whatIBring: string
  projectProud: string
  myJourney: string
  phone: string
  linkedinUrl: string
  portfolioUrl: string
  hideMedia: boolean
  hasResume: boolean
  hasPhoto: boolean
  years: number
  photoUrl: string | null
  pitch: { status: string; durationSec: number; pullQuote: string; posterUrl: string | null } | null
  experiences: Exp[]
  skills: Skill[]
  certificates: { id: string; name: string; issuer: string; issuedOn: string; status: string }[]
  assessments: {
    id: string
    label: string
    score: number
    status: string
    published: boolean
    expired: boolean
  }[]
}

const VIS: Record<string, [string, 'success' | 'info' | 'neutral' | 'warning']> = {
  PUBLISHED: ['Published', 'success'],
  IN_REVIEW: ['In review', 'info'],
  DRAFT: ['Draft', 'neutral'],
  PAUSED: ['Paused', 'warning'],
}
const PITCH: Record<string, string> = {
  DRAFT: 'Draft',
  SUBMITTED: 'In review',
  CHANGES_REQUESTED: 'Retake requested',
  APPROVED: 'Approved',
  REJECTED: 'Not approved',
  PUBLISHED: 'Published',
  ARCHIVED: 'Archived',
}
const MODES = ['ONSITE', 'HYBRID', 'REMOTE']
const modeLabel = (m: string) => m[0] + m.slice(1).toLowerCase()
const notice = (n: number) => (n === 0 ? 'Immediate joiner' : `${n} days’ notice`)
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

function useSaver() {
  const [busy, setBusy] = useState<string | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const run = async (key: string, url: string, init: Parameters<typeof api>[1], ok = 'Saved.') => {
    setBusy(key)
    setErrors((e) => ({ ...e, [key]: '' }))
    const r = await api(url, init)
    setBusy(null)
    if (r.error) {
      setErrors((e) => ({ ...e, [key]: r.error!.message }))
      return false
    }
    flashNext(ok)
    return true
  }
  return { busy, errors, run }
}

/** One profile section: a summary row that opens into its own editor. Only one editor is open at a time. */
function SectionRow({
  id,
  title,
  summary,
  open,
  onToggle,
  dirty,
  private: priv,
  children,
}: {
  id: string
  title: string
  summary: React.ReactNode
  open: boolean
  onToggle: () => void
  dirty?: boolean
  private?: boolean
  children: React.ReactNode
}) {
  return (
    <li id={`section-${id}`} className={cn('scroll-mt-24', open && 'bg-surface/60')}>
      <div className="flex items-start gap-md px-5 py-lg sm:px-[26px]">
        <div className="min-w-0 flex-1">
          <h3 className="flex flex-wrap items-center gap-sm font-heading text-title-md text-primary">
            {title}
            {priv && (
              <span className="inline-flex items-center gap-xs text-label-sm font-medium text-text-secondary">
                <Lock size={14} strokeWidth={1.8} aria-hidden /> Private
              </span>
            )}
            {dirty && <StatusChip tone="warning">Unsaved changes</StatusChip>}
          </h3>
          {!open && <div className="mt-xs min-w-0 text-body-sm text-text-secondary">{summary}</div>}
        </div>
        <Button
          variant={open ? 'ghost' : 'secondary'}
          size="sm"
          aria-expanded={open}
          aria-controls={`editor-${id}`}
          onClick={onToggle}
          aria-label={open ? `Close ${title}` : `Edit ${title}`}
        >
          {open ? (
            <>
              <ChevronDown className="rotate-180" aria-hidden />{' '}
              <span className="hidden min-[360px]:inline">Close</span>
            </>
          ) : (
            <>
              <Pencil aria-hidden /> <span className="hidden min-[360px]:inline">Edit</span>
            </>
          )}
        </Button>
      </div>
      {open && (
        <div id={`editor-${id}`} className="px-5 pb-xl sm:px-[26px]">
          {children}
        </div>
      )}
    </li>
  )
}

function EditorActions({
  onCancel,
  onSave,
  busy,
  disabled,
  label = 'Save',
}: {
  onCancel: () => void
  onSave: () => void
  busy?: boolean
  disabled?: boolean
  label?: string
}) {
  return (
    <div className="mt-lg flex flex-wrap justify-end gap-sm">
      <Button variant="ghost" onClick={onCancel}>
        Cancel
      </Button>
      <Button loading={busy} disabled={disabled} onClick={onSave}>
        {label}
      </Button>
    </div>
  )
}

function SectionError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p
      role="alert"
      className="mb-md rounded-md bg-danger-container px-md py-sm text-body-sm text-on-danger-container"
    >
      {message} Your changes are still here; fix them and save again.
    </p>
  )
}

export function ProfileEditor({
  data,
  catalog,
  strength,
}: {
  data: Data
  catalog: { id: string; name: string; hasExam: boolean }[]
  strength: { score: number; next: string | null }
}) {
  const saver = useSaver()
  const toast = useToast()
  const initialBasics = { ...data.basics, payAmount: String(data.basics.payAmount) }
  const [b, setB] = useState(initialBasics)
  const [headline, setHeadline] = useState(data.headline)
  const story0 = { whatIBring: data.whatIBring, projectProud: data.projectProud, myJourney: data.myJourney }
  const [story, setStory] = useState(story0)
  const priv0 = {
    phone: data.phone,
    linkedinUrl: data.linkedinUrl,
    portfolioUrl: data.portfolioUrl,
    hideMedia: data.hideMedia,
  }
  const [priv, setPriv] = useState(priv0)
  const [fileErr, setFileErr] = useState<string | null>(null)
  const [uploading, setUploading] = useState<'resume' | 'photo' | null>(null)
  const photoInput = useRef<HTMLInputElement>(null)
  const upload = async (kind: 'resume' | 'photo', f: File | undefined) => {
    if (!f) return
    setFileErr(null)
    setUploading(kind)
    const form = new FormData()
    form.set('kind', kind)
    form.set('file', f)
    const res = await fetch('/api/candidate/files', { method: 'POST', body: form }).catch(() => null)
    if (res?.ok) return location.reload()
    setUploading(null)
    const body = (await res?.json().catch(() => null)) as { error?: { message?: string } } | null
    setFileErr(body?.error?.message ?? 'The upload did not finish. Check your connection and try again.')
  }
  const [skills, setSkills] = useState(data.skills)
  const [pick, setPick] = useState('')
  const [expOpen, setExpOpen] = useState<null | Partial<Exp>>(null)
  const [certOpen, setCertOpen] = useState(false)
  const [cert, setCert] = useState({ name: '', issuer: '', issuedOn: '' })
  const [certFile, setCertFile] = useState<File | null>(null)
  const [pauseOpen, setPauseOpen] = useState(false)
  const [hideBusy, setHideBusy] = useState(false)
  const reload = (ok: boolean) => ok && location.reload()
  const [vLabel, vTone] = VIS[data.visibility] ?? VIS.DRAFT

  const dirty: Record<string, boolean> = {
    work: headline !== data.headline || !same(b, initialBasics),
    story: story.whatIBring !== data.whatIBring || story.myJourney !== data.myJourney,
    project: story.projectProud !== data.projectProud,
    skills: !same(skills, data.skills),
    private:
      priv.phone !== data.phone ||
      priv.linkedinUrl !== data.linkedinUrl ||
      priv.portfolioUrl !== data.portfolioUrl,
  }
  const anyDirty = Object.values(dirty).some(Boolean)
  const [open, setOpen] = useState<string | null>(null)

  useEffect(() => {
    if (!anyDirty) return
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [anyDirty])

  const discard = (id: string) => {
    if (id === 'work') {
      setB(initialBasics)
      setHeadline(data.headline)
    }
    if (id === 'story') setStory((s) => ({ ...s, whatIBring: data.whatIBring, myJourney: data.myJourney }))
    if (id === 'project') setStory((s) => ({ ...s, projectProud: data.projectProud }))
    if (id === 'skills') setSkills(data.skills)
    if (id === 'private') setPriv({ ...priv0, hideMedia: priv.hideMedia })
  }
  const toggle = (id: string) => {
    const leaving = open
    if (leaving && dirty[leaving]) {
      if (!window.confirm('You have unsaved changes in this section. Discard them?')) return
      discard(leaving)
    }
    setOpen(leaving === id ? null : id)
    if (leaving !== id)
      requestAnimationFrame(() =>
        document.getElementById(`section-${id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }),
      )
  }
  const cancel = (id: string) => {
    discard(id)
    setOpen(null)
  }

  const saveHideMedia = async (v: boolean) => {
    setHideBusy(true)
    setPriv((p) => ({ ...p, hideMedia: v }))
    const r = await api('/api/candidate/me', {
      method: 'PATCH',
      json: { block: 'private', value: { ...priv0, hideMedia: v } },
    })
    setHideBusy(false)
    if (r.error) {
      setPriv((p) => ({ ...p, hideMedia: !v }))
      return toast.show(r.error.message, { tone: 'error' })
    }
    toast.show(v ? 'Text-first review is on.' : 'Companies can see your video and photo again.')
  }

  const verified = data.skills.filter((s) => s.verifiedBy !== 'NONE')
  const quote = data.pitch?.pullQuote
  const shownScores = data.assessments.filter((a) => a.published && !a.expired).length

  return (
    <div className="flex flex-col gap-lg">
      <PageTop
        title="My profile"
        actions={
          <LinkButton href="/c/profile/preview" variant="secondary">
            <Eye aria-hidden /> Employer view
          </LinkButton>
        }
      >
        Manage what companies see. Edit one section at a time.
      </PageTop>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.65fr)_minmax(265px,1fr)] lg:items-start">
        <div className="flex min-w-0 flex-col gap-5">
          <Card>
            <div className="flex flex-col gap-lg sm:flex-row sm:items-start">
              <div className="relative shrink-0 self-start">
                {data.photoUrl ? (
                  <Image
                    unoptimized
                    src={data.photoUrl}
                    alt=""
                    width={112}
                    height={112}
                    className="size-24 rounded-2xl bg-surface-container object-cover sm:size-28"
                  />
                ) : (
                  <Monogram text={data.name.slice(0, 1)} size={96} className="rounded-2xl" />
                )}
                <input
                  ref={photoInput}
                  type="file"
                  accept="image/jpeg,image/png"
                  aria-label="Upload profile photo"
                  className="sr-only"
                  onChange={(e) => upload('photo', e.target.files?.[0])}
                />
                <button
                  type="button"
                  onClick={() => photoInput.current?.click()}
                  aria-label={data.hasPhoto ? 'Replace profile photo' : 'Add a profile photo'}
                  className="absolute -bottom-2 -right-2 grid size-11 place-items-center rounded-full border border-outline bg-surface-card text-primary shadow-1 hover:bg-surface"
                >
                  <Camera size={18} strokeWidth={1.8} aria-hidden />
                </button>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-sm">
                  <h2 className="font-heading text-h2 text-primary">{data.name}</h2>
                  <StatusChip tone={vTone}>{vLabel}</StatusChip>
                </div>
                <p className="mt-xs text-body-md font-semibold text-on-surface">{data.basics.currentTitle}</p>
                <p className="text-body-sm text-text-secondary">
                  {[
                    data.basics.city,
                    `${data.years} years of experience`,
                    notice(data.basics.noticePeriodDays),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </p>
                {uploading === 'photo' && (
                  <p role="status" className="mt-xs text-body-sm text-text-secondary">
                    Uploading photo
                  </p>
                )}
              </div>
            </div>
            {quote ? (
              <blockquote className="mt-lg border-l-[3px] border-brand-gold pl-lg font-heading text-quote text-primary">
                &ldquo;{quote}&rdquo;
              </blockquote>
            ) : data.headline ? (
              <p className="mt-lg text-body-lg text-on-surface">{data.headline}</p>
            ) : null}
            {data.skills.length > 0 && (
              <ul className="mt-lg flex flex-wrap gap-sm" aria-label="Skills">
                {data.skills.map((s) => (
                  <li key={s.skillId}>
                    {s.verifiedBy !== 'NONE' ? (
                      <SkillBadge
                        name={s.name}
                        source={s.examScore ? `Exam ${s.examScore}` : 'Checked by MIYO desk'}
                      />
                    ) : (
                      <Chip>{s.name}</Chip>
                    )}
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-lg border-t border-outline pt-lg">
              <div className="flex items-baseline justify-between text-body-sm">
                <span className="font-semibold text-on-surface">Profile strength</span>
                <span className="tabular text-on-surface">{strength.score}%</span>
              </div>
              <div className="mt-sm">
                <Meter value={strength.score} label="Profile strength" />
              </div>
              {strength.next && <p className="mt-sm text-body-sm text-text-secondary">{strength.next}</p>}
            </div>
            {fileErr && (
              <p role="alert" className="mt-md text-body-sm text-danger">
                {fileErr}
              </p>
            )}
          </Card>

          <section className="rounded-xl border border-outline bg-surface-card" aria-labelledby="details-h">
            <div className="px-5 pt-5 sm:px-[26px] sm:pt-[26px]">
              <h2 id="details-h" className="font-heading text-h2 text-primary">
                Profile details
              </h2>
              <p className="mt-xs text-body-sm text-text-secondary">
                Open a section to edit it. Each one saves on its own.
              </p>
            </div>
            <ul className="mt-md divide-y divide-outline border-t border-outline">
              <SectionRow
                id="work"
                title="Work preferences"
                open={open === 'work'}
                onToggle={() => toggle('work')}
                dirty={dirty.work}
                summary={
                  <>
                    {data.headline && <span className="block text-on-surface">{data.headline}</span>}
                    {[
                      data.basics.workModes.map(modeLabel).join(', ') || 'No work mode set',
                      data.basics.city,
                      notice(data.basics.noticePeriodDays),
                      'Pay shown as a band',
                    ].join(' · ')}
                  </>
                }
              >
                <SectionError message={saver.errors.headline || saver.errors.basics} />
                <div className="grid gap-lg sm:grid-cols-2">
                  <Field
                    label="Headline"
                    counter={{ value: headline.length, max: 90 }}
                    error={saver.errors.headline}
                    className="sm:col-span-2"
                  >
                    {(p) => <Input {...p} value={headline} onChange={(e) => setHeadline(e.target.value)} />}
                  </Field>
                  <Field label="Current title" error={saver.errors.basics}>
                    {(p) => (
                      <Input
                        {...p}
                        value={b.currentTitle}
                        onChange={(e) => setB({ ...b, currentTitle: e.target.value })}
                      />
                    )}
                  </Field>
                  <Field label="City">
                    {(p) => (
                      <Input {...p} value={b.city} onChange={(e) => setB({ ...b, city: e.target.value })} />
                    )}
                  </Field>
                  <Field label="Notice period">
                    {(p) => (
                      <Select
                        {...p}
                        value={b.noticePeriodDays}
                        onChange={(e) => setB({ ...b, noticePeriodDays: Number(e.target.value) })}
                      >
                        {NOTICE_OPTIONS.map((n) => (
                          <option key={n} value={n}>
                            {n === 0 ? 'Immediate' : `${n} days`}
                          </option>
                        ))}
                      </Select>
                    )}
                  </Field>
                  <Field
                    label={b.payCurrency === 'INR' ? 'Expected pay (lakh a year)' : 'Expected pay (a month)'}
                    helper="Companies see a band, never this number, until you accept a match."
                  >
                    {(p) => (
                      <CurrencyInput
                        {...p}
                        prefix={b.payCurrency === 'INR' ? '₹' : 'AED'}
                        value={b.payAmount}
                        onChange={(e) => setB({ ...b, payAmount: e.target.value.replace(/[^\d.]/g, '') })}
                      />
                    )}
                  </Field>
                  <fieldset className="sm:col-span-2">
                    <legend className="text-label-md text-on-surface">Work modes</legend>
                    <div className="flex flex-wrap gap-x-6">
                      {MODES.map((m) => (
                        <Checkbox
                          key={m}
                          label={modeLabel(m)}
                          checked={b.workModes.includes(m)}
                          onChange={(e) =>
                            setB({
                              ...b,
                              workModes: e.target.checked
                                ? [...b.workModes, m]
                                : b.workModes.filter((x) => x !== m),
                            })
                          }
                        />
                      ))}
                    </div>
                  </fieldset>
                </div>
                <EditorActions
                  onCancel={() => cancel('work')}
                  busy={saver.busy === 'basics' || saver.busy === 'headline'}
                  disabled={!dirty.work || headline.length > 90}
                  onSave={async () => {
                    const ok1 =
                      headline === data.headline ||
                      (await saver.run('headline', '/api/candidate/me', {
                        method: 'PATCH',
                        json: { block: 'headline', value: headline },
                      }))
                    const ok2 =
                      ok1 &&
                      (same(b, initialBasics) ||
                        (await saver.run('basics', '/api/candidate/me', {
                          method: 'PATCH',
                          json: { block: 'basics', value: { ...b, payAmount: Number(b.payAmount) } },
                        })))
                    reload(!!ok2)
                  }}
                />
              </SectionRow>

              <SectionRow
                id="story"
                title="Your story"
                open={open === 'story'}
                onToggle={() => toggle('story')}
                dirty={dirty.story}
                summary={
                  data.whatIBring || data.myJourney ? (
                    <span className="line-clamp-2">{data.whatIBring || data.myJourney}</span>
                  ) : (
                    'Two or three sentences on what you are best at, and how you got here.'
                  )
                }
              >
                {(
                  [
                    ['whatIBring', 'What I bring', 400, 'Two or three sentences on what you are best at.'],
                    ['myJourney', 'My journey', 600, 'How you got here, in a few lines.'],
                  ] as const
                ).map(([key, label, max, empty]) => (
                  <Field
                    key={key}
                    label={label}
                    helper={!data[key] ? empty : undefined}
                    error={saver.errors[key]}
                    counter={{ value: story[key].length, max }}
                    className="mb-lg"
                  >
                    {(p) => (
                      <Textarea
                        {...p}
                        value={story[key]}
                        onChange={(e) => setStory({ ...story, [key]: e.target.value })}
                        rows={key === 'myJourney' ? 5 : 4}
                      />
                    )}
                  </Field>
                ))}
                <StoryActions
                  keys={['whatIBring', 'myJourney']}
                  story={story}
                  initial={story0}
                  saver={saver}
                  limits={{ whatIBring: 400, myJourney: 600 }}
                  onCancel={() => cancel('story')}
                />
              </SectionRow>

              <SectionRow
                id="project"
                title="Projects"
                open={open === 'project'}
                onToggle={() => toggle('project')}
                dirty={dirty.project}
                summary={
                  data.projectProud ? (
                    <span className="line-clamp-2">{data.projectProud}</span>
                  ) : (
                    'Add one project with a number in it. Companies read this right after your video.'
                  )
                }
              >
                <Field
                  label="A project I'm proud of"
                  helper={!data.projectProud ? 'Add one project with a number in it.' : undefined}
                  error={saver.errors.projectProud}
                  counter={{ value: story.projectProud.length, max: 400 }}
                >
                  {(p) => (
                    <Textarea
                      {...p}
                      value={story.projectProud}
                      onChange={(e) => setStory({ ...story, projectProud: e.target.value })}
                      rows={4}
                    />
                  )}
                </Field>
                <StoryActions
                  keys={['projectProud']}
                  story={story}
                  initial={story0}
                  saver={saver}
                  limits={{ projectProud: 400 }}
                  onCancel={() => cancel('project')}
                />
              </SectionRow>

              <SectionRow
                id="experience"
                title="Experience"
                open={open === 'experience'}
                onToggle={() => toggle('experience')}
                summary={
                  data.experiences.length
                    ? `${data.experiences[0].title} · shown as “${data.experiences[0].orgDescriptor}”${data.experiences.length > 1 ? ` · and ${data.experiences.length - 1} more` : ''}`
                    : 'Add your current job so companies see where your skills come from.'
                }
              >
                <p className="text-body-sm text-text-secondary">
                  Employer names stay hidden until a match. Companies see your descriptor instead.
                </p>
                <SectionError message={saver.errors.exp && !expOpen ? saver.errors.exp : undefined} />
                <ul className="mt-sm divide-y divide-outline">
                  {data.experiences.map((e) => (
                    <li key={e.id} className="flex items-start justify-between gap-md py-md">
                      <div className="min-w-0">
                        <p className="font-semibold text-on-surface">{e.title}</p>
                        <p className="text-body-sm text-text-secondary">
                          {e.org} · shown as &ldquo;{e.orgDescriptor}&rdquo;
                        </p>
                        <p className="tabular text-body-sm text-text-secondary">
                          {e.startDate} to {e.endDate || 'now'}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-xs">
                        <Button variant="ghost" size="sm" onClick={() => setExpOpen(e)}>
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${e.title}`}
                          onClick={() =>
                            saver
                              .run(
                                'exp',
                                `/api/candidate/experience/${e.id}`,
                                { method: 'DELETE' },
                                'Removed.',
                              )
                              .then(reload)
                          }
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
                <Button variant="secondary" className="mt-sm" onClick={() => setExpOpen({ kind: 'JOB' })}>
                  <Plus aria-hidden /> Add experience
                </Button>
              </SectionRow>

              <SectionRow
                id="skills"
                title="Skills"
                open={open === 'skills'}
                onToggle={() => toggle('skills')}
                dirty={dirty.skills}
                summary={
                  data.skills.length
                    ? `${data.skills.length} ${data.skills.length === 1 ? 'skill' : 'skills'}, ${verified.length} verified`
                    : 'Add up to eight skills.'
                }
              >
                <SectionError message={saver.errors.skills} />
                <ul className="divide-y divide-outline">
                  {skills.map((s, i) => (
                    <li key={s.skillId} className="flex flex-wrap items-center gap-sm py-md">
                      <span className="min-w-0 flex-1">
                        {s.verifiedBy !== 'NONE' ? (
                          <SkillBadge
                            name={s.name}
                            source={s.examScore ? `Exam ${s.examScore}` : 'Checked by MIYO desk'}
                          />
                        ) : (
                          <Chip>{s.name}</Chip>
                        )}
                      </span>
                      <Select
                        aria-label={`${s.name} level`}
                        className="w-44"
                        value={s.level}
                        onChange={(e) =>
                          setSkills(
                            skills.map((k, j) => (j === i ? { ...k, level: Number(e.target.value) } : k)),
                          )
                        }
                      >
                        {[1, 2, 3, 4, 5].map((l) => (
                          <option key={l} value={l}>
                            {l} {SKILL_LEVEL_LABEL[l]}
                          </option>
                        ))}
                      </Select>
                      {s.hasExam && s.verifiedBy === 'NONE' && (
                        <LinkButton href="/c/assessments" variant="ghost" size="sm">
                          Take exam
                        </LinkButton>
                      )}
                      <button
                        type="button"
                        aria-label={`Remove ${s.name}`}
                        className="grid size-11 place-items-center rounded-[10px] text-text-secondary hover:bg-surface-container hover:text-primary"
                        onClick={() => setSkills(skills.filter((_, j) => j !== i))}
                      >
                        <X size={18} strokeWidth={1.8} aria-hidden />
                      </button>
                    </li>
                  ))}
                </ul>
                {skills.length < 8 && (
                  <div className="mt-md flex gap-sm">
                    <Select aria-label="Add a skill" value={pick} onChange={(e) => setPick(e.target.value)}>
                      <option value="">Add a skill</option>
                      {catalog
                        .filter((c) => !skills.some((s) => s.skillId === c.id))
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                    </Select>
                    <Button
                      variant="secondary"
                      disabled={!pick}
                      onClick={() => {
                        const c = catalog.find((x) => x.id === pick)!
                        setSkills([
                          ...skills,
                          {
                            skillId: c.id,
                            name: c.name,
                            hasExam: c.hasExam,
                            level: 3,
                            years: 1,
                            verifiedBy: 'NONE',
                            examScore: null,
                          },
                        ])
                        setPick('')
                      }}
                    >
                      Add
                    </Button>
                  </div>
                )}
                <EditorActions
                  label="Save skills"
                  onCancel={() => cancel('skills')}
                  busy={saver.busy === 'skills'}
                  disabled={!dirty.skills}
                  onSave={() =>
                    saver
                      .run('skills', '/api/candidate/skills', {
                        method: 'PUT',
                        json: skills.map(({ skillId, level, years }) => ({ skillId, level, years })),
                      })
                      .then(reload)
                  }
                />
              </SectionRow>

              <SectionRow
                id="certificates"
                title="Certificates"
                open={open === 'certificates'}
                onToggle={() => toggle('certificates')}
                summary={
                  data.certificates.length
                    ? data.certificates.map((c) => c.name).join(' · ')
                    : 'Add a certificate to show a skill without an exam.'
                }
              >
                <SectionError message={saver.errors.cert} />
                <ul className="divide-y divide-outline">
                  {data.certificates.map((c) => (
                    <li key={c.id} className="flex flex-wrap items-center justify-between gap-md py-md">
                      <div className="min-w-0">
                        <p className="text-body-md font-semibold text-on-surface">{c.name}</p>
                        <p className="text-body-sm text-text-secondary">
                          {c.issuer} · <span className="tabular">{c.issuedOn}</span>
                        </p>
                      </div>
                      <div className="flex items-center gap-sm">
                        <StatusChip
                          tone={
                            c.status === 'VERIFIED' ? 'success' : c.status === 'REJECTED' ? 'danger' : 'info'
                          }
                        >
                          {c.status === 'VERIFIED'
                            ? 'Checked'
                            : c.status === 'REJECTED'
                              ? 'Not accepted'
                              : 'Waiting for MIYO'}
                        </StatusChip>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Delete ${c.name}`}
                          onClick={() =>
                            saver
                              .run(
                                'cert',
                                `/api/candidate/certificates/${c.id}`,
                                { method: 'DELETE' },
                                'Removed.',
                              )
                              .then(reload)
                          }
                        >
                          <Trash2 aria-hidden />
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
                <Button variant="secondary" className="mt-sm" onClick={() => setCertOpen(true)}>
                  <Plus aria-hidden /> Add a certificate
                </Button>
              </SectionRow>

              <SectionRow
                id="scores"
                title="Scores you show"
                open={open === 'scores'}
                onToggle={() => toggle('scores')}
                summary={
                  data.assessments.length
                    ? `${shownScores} of ${data.assessments.length} shown to companies`
                    : 'No scores yet. Exams and the AI interview are in Assessments.'
                }
              >
                <ul className="divide-y divide-outline">
                  {data.assessments.map((a) => {
                    const locked = a.status !== 'SCORED' || a.expired
                    return (
                      <li key={a.id} className="flex items-center justify-between gap-md py-sm">
                        <span className="min-w-0 text-body-md text-on-surface">
                          {a.label} <span className="tabular font-semibold">{a.score}</span>
                          {a.expired && (
                            <span className="block text-body-sm text-text-secondary">
                              Expired. Retake to show it again.
                            </span>
                          )}
                          {!a.expired && a.status !== 'SCORED' && (
                            <span className="block text-body-sm text-text-secondary">
                              Pending review by the MIYO desk.
                            </span>
                          )}
                          {saver.errors[`a${a.id}`] && (
                            <span role="alert" className="block text-body-sm text-danger">
                              {saver.errors[`a${a.id}`]}
                            </span>
                          )}
                        </span>
                        <Checkbox
                          label="Show"
                          checked={a.published && !a.expired}
                          disabled={locked || saver.busy === `a${a.id}`}
                          onChange={(e) =>
                            saver
                              .run(`a${a.id}`, `/api/assessments/${a.id}/publish`, {
                                json: { published: e.target.checked },
                              })
                              .then(reload)
                          }
                        />
                      </li>
                    )
                  })}
                  {!data.assessments.length && (
                    <li className="py-sm text-body-sm text-on-surface">
                      No scores yet. Exams and the AI interview are in Assessments.
                    </li>
                  )}
                </ul>
                <LinkButton href="/c/assessments" variant="secondary" className="mt-sm">
                  Open assessments
                </LinkButton>
              </SectionRow>

              <SectionRow
                id="private"
                title="Contact and résumé"
                private
                open={open === 'private'}
                onToggle={() => toggle('private')}
                dirty={dirty.private}
                summary={
                  <>
                    Shared only with a company after you accept its match.{' '}
                    {[
                      data.phone ? 'Phone added' : 'No phone',
                      data.linkedinUrl ? 'LinkedIn added' : 'No LinkedIn',
                      data.hasResume ? 'Résumé on file' : 'No résumé',
                    ].join(' · ')}
                  </>
                }
              >
                <p className="mb-lg text-body-sm text-text-secondary">
                  Shared only with a company after you accept its match.
                </p>
                <SectionError message={saver.errors.private} />
                <div className="grid gap-lg sm:grid-cols-2">
                  <Field label="Phone" error={saver.errors.private}>
                    {(p) => (
                      <Input
                        {...p}
                        value={priv.phone}
                        onChange={(e) => setPriv({ ...priv, phone: e.target.value })}
                        inputMode="tel"
                      />
                    )}
                  </Field>
                  <Field label="LinkedIn">
                    {(p) => (
                      <Input
                        {...p}
                        value={priv.linkedinUrl}
                        onChange={(e) => setPriv({ ...priv, linkedinUrl: e.target.value })}
                      />
                    )}
                  </Field>
                  <Field
                    label="Portfolio or website (optional)"
                    helper="Shared with your contact details."
                    className="sm:col-span-2"
                  >
                    {(p) => (
                      <Input
                        {...p}
                        type="url"
                        value={priv.portfolioUrl}
                        onChange={(e) => setPriv({ ...priv, portfolioUrl: e.target.value })}
                      />
                    )}
                  </Field>
                </div>
                <EditorActions
                  onCancel={() => cancel('private')}
                  busy={saver.busy === 'private'}
                  disabled={!dirty.private}
                  onSave={() =>
                    saver
                      .run('private', '/api/candidate/me', {
                        method: 'PATCH',
                        json: { block: 'private', value: priv },
                      })
                      .then(reload)
                  }
                />
                <div className="mt-xl border-t border-outline pt-lg">
                  <p className="text-label-lg text-on-surface">Résumé</p>
                  <p className="text-body-sm text-text-secondary">
                    {data.hasResume
                      ? 'On file. Upload again to replace it.'
                      : 'Not uploaded. PDF, up to 4 MB.'}{' '}
                    Uploads save straight away.
                  </p>
                  <input
                    type="file"
                    accept="application/pdf"
                    aria-label="Upload résumé (PDF)"
                    className="mt-sm block w-full text-body-sm file:mr-md file:min-h-[44px] file:rounded-[10px] file:border file:border-outline-strong file:bg-surface-card file:px-lg file:font-semibold file:text-primary"
                    onChange={(e) => upload('resume', e.target.files?.[0])}
                  />
                  {uploading === 'resume' && (
                    <p role="status" className="mt-xs text-body-sm text-text-secondary">
                      Uploading résumé
                    </p>
                  )}
                  {fileErr && (
                    <p role="alert" className="mt-sm text-body-sm text-danger">
                      {fileErr}
                    </p>
                  )}
                </div>
              </SectionRow>
            </ul>
          </section>
        </div>

        <aside className="flex min-w-0 flex-col gap-5" aria-label="Pitch and visibility">
          <Card>
            <div className="flex items-center justify-between gap-sm">
              <h2 className="font-heading text-title-lg text-primary">My pitch</h2>
              {data.pitch && (
                <Chip>
                  <span className="tabular">{data.pitch.durationSec} sec</span>
                </Chip>
              )}
            </div>
            {data.pitch?.posterUrl && !priv.hideMedia ? (
              <div className="relative mt-md aspect-[16/10] overflow-hidden rounded-2xl bg-deep-navy">
                <Image
                  unoptimized
                  src={data.pitch.posterUrl}
                  alt=""
                  fill
                  className="object-cover object-[50%_25%]"
                />
                <div className="absolute inset-x-0 bottom-0 flex items-center gap-sm bg-deep-navy/55 px-md py-sm text-label-md text-on-primary">
                  <Video size={16} strokeWidth={1.8} aria-hidden />
                  {PITCH[data.pitch.status] ?? 'Draft'}
                </div>
              </div>
            ) : (
              <div className="mt-md grid aspect-[4/3] place-items-center rounded-2xl bg-surface-container px-lg text-center text-body-sm text-text-secondary">
                {data.pitch
                  ? priv.hideMedia
                    ? 'Text-first review is on. Companies read your transcript instead of the video.'
                    : `Status: ${PITCH[data.pitch.status] ?? 'Draft'}`
                  : 'No pitch yet. Companies see it before your name.'}
              </div>
            )}
            <p className="mt-md text-body-sm text-text-secondary">
              {data.pitch
                ? 'Visible to eligible companies once published. Recording a new one needs another review.'
                : 'Record your 60-second pitch. Companies see it before your name.'}
            </p>
            <div className="mt-md flex flex-col gap-sm">
              <LinkButton href="/c/pitch" variant={data.pitch ? 'secondary' : 'accent'} full>
                {data.pitch ? 'Record a new pitch' : 'Record my pitch'}
              </LinkButton>
              <LinkButton href="/c/profile/preview" variant="ghost" full>
                <Eye aria-hidden /> Preview as a company
              </LinkButton>
            </div>
          </Card>

          <Card>
            <h2 className="font-heading text-title-lg text-primary">Who sees what</h2>
            <div className="mt-md flex items-center gap-sm">
              <StatusChip tone={vTone}>{vLabel}</StatusChip>
              <span className="text-body-sm text-text-secondary">
                {data.visibility === 'PUBLISHED'
                  ? 'In company decks'
                  : data.visibility === 'PAUSED'
                    ? 'Hidden from companies'
                    : 'Not visible yet'}
              </span>
            </div>
            {data.visibility === 'PUBLISHED' && (
              <p className="mt-sm text-body-sm text-on-surface">
                Your profile is in company decks. Pausing removes it at once; your matches continue.
              </p>
            )}
            {data.visibility === 'PAUSED' && (
              <p className="mt-sm text-body-sm text-on-surface">
                Your profile is paused. Companies cannot see it.
              </p>
            )}
            {(data.visibility === 'DRAFT' || data.visibility === 'IN_REVIEW') && (
              <p className="mt-sm text-body-sm text-on-surface">
                Your profile goes live when the MIYO desk approves your pitch and you publish it.
              </p>
            )}
            <dl className="mt-lg divide-y divide-outline border-y border-outline text-body-sm">
              <div className="py-sm">
                <dt className="text-text-secondary">Before a match</dt>
                <dd className="text-on-surface">First name, last initial, pitch, skills, pay band</dd>
              </div>
              <div className="py-sm">
                <dt className="text-text-secondary">After you accept</dt>
                <dd className="text-on-surface">Full name, contact, employers, résumé</dd>
              </div>
            </dl>
            <Checkbox
              className="mt-sm"
              label="Text-first review: companies see my transcript, not my photo or video"
              checked={priv.hideMedia}
              disabled={hideBusy}
              onChange={(e) => saveHideMedia(e.target.checked)}
            />
            <p className="text-body-sm text-text-secondary">
              Nobody is judged on looks. This hides your video and photo from every company; your words stay.
            </p>
            <div className="mt-lg flex flex-col gap-sm">
              {data.visibility === 'PUBLISHED' && (
                <Button variant="danger" full onClick={() => setPauseOpen(true)}>
                  Pause my profile
                </Button>
              )}
              {data.visibility === 'PAUSED' && (
                <Button
                  variant="primary"
                  full
                  loading={saver.busy === 'vis'}
                  onClick={() =>
                    saver
                      .run(
                        'vis',
                        '/api/candidate/visibility',
                        { json: { action: 'resume' } },
                        'Your profile is back in company decks.',
                      )
                      .then(reload)
                  }
                >
                  Resume my profile
                </Button>
              )}
              {saver.errors.vis && (
                <p role="alert" className="text-body-sm text-danger">
                  {saver.errors.vis}
                </p>
              )}
              <LinkButton href="/c/settings" variant="ghost" full>
                <Settings aria-hidden /> Blocked companies, data export and account
              </LinkButton>
            </div>
          </Card>
        </aside>
      </div>

      <Sheet
        open={pauseOpen}
        onOpenChange={setPauseOpen}
        title="Pause your profile?"
        description="Companies stop seeing you in their decks right away. Your active matches and chats continue."
        footer={
          <>
            <Button variant="secondary" onClick={() => setPauseOpen(false)}>
              Keep it live
            </Button>
            <Button
              variant="danger-solid"
              loading={saver.busy === 'vis'}
              onClick={() =>
                saver
                  .run('vis', '/api/candidate/visibility', { json: { action: 'pause' } }, 'Profile paused.')
                  .then(reload)
              }
            >
              Pause my profile
            </Button>
          </>
        }
      />

      <Sheet
        open={!!expOpen}
        onOpenChange={(o) => !o && setExpOpen(null)}
        title={expOpen?.id ? 'Edit experience' : 'Add experience'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setExpOpen(null)}>
              Cancel
            </Button>
            <Button
              loading={saver.busy === 'exp'}
              onClick={() =>
                saver
                  .run(
                    'exp',
                    expOpen?.id ? `/api/candidate/experience/${expOpen.id}` : '/api/candidate/experience',
                    {
                      method: expOpen?.id ? 'PATCH' : 'POST',
                      json: {
                        ...expOpen,
                        startDate: expOpen?.startDate ? `${expOpen.startDate}-01` : '',
                        endDate: expOpen?.endDate ? `${expOpen.endDate}-01` : null,
                      },
                    },
                  )
                  .then(reload)
              }
            >
              Save experience
            </Button>
          </>
        }
      >
        {expOpen && (
          <div className="space-y-lg">
            {saver.errors.exp && (
              <p role="alert" className="text-body-sm text-danger">
                {saver.errors.exp}
              </p>
            )}
            <Field label="Type">
              {(p) => (
                <Select
                  {...p}
                  value={expOpen.kind}
                  onChange={(e) => setExpOpen({ ...expOpen, kind: e.target.value })}
                >
                  <option value="JOB">Job</option>
                  <option value="EDUCATION">Education</option>
                </Select>
              )}
            </Field>
            <Field label="Title or course">
              {(p) => (
                <Input
                  {...p}
                  value={expOpen.title ?? ''}
                  onChange={(e) => setExpOpen({ ...expOpen, title: e.target.value })}
                />
              )}
            </Field>
            <Field label="Organisation" helper="Hidden until you accept a match.">
              {(p) => (
                <Input
                  {...p}
                  value={expOpen.org ?? ''}
                  onChange={(e) => setExpOpen({ ...expOpen, org: e.target.value })}
                />
              )}
            </Field>
            <Field label="What companies see instead" helper='e.g. "Fintech, 200 people, Bengaluru"'>
              {(p) => (
                <Input
                  {...p}
                  value={expOpen.orgDescriptor ?? ''}
                  onChange={(e) => setExpOpen({ ...expOpen, orgDescriptor: e.target.value })}
                />
              )}
            </Field>
            <div className="grid grid-cols-2 gap-md">
              <Field label="From">
                {(p) => (
                  <Input
                    {...p}
                    type="month"
                    value={expOpen.startDate ?? ''}
                    onChange={(e) => setExpOpen({ ...expOpen, startDate: e.target.value })}
                  />
                )}
              </Field>
              <Field label="To" helper="Leave empty if current.">
                {(p) => (
                  <Input
                    {...p}
                    type="month"
                    value={expOpen.endDate ?? ''}
                    onChange={(e) => setExpOpen({ ...expOpen, endDate: e.target.value })}
                  />
                )}
              </Field>
            </div>
            <Field label="Summary" counter={{ value: (expOpen.summary ?? '').length, max: 280 }}>
              {(p) => (
                <Textarea
                  {...p}
                  value={expOpen.summary ?? ''}
                  onChange={(e) => setExpOpen({ ...expOpen, summary: e.target.value })}
                />
              )}
            </Field>
          </div>
        )}
      </Sheet>

      <Sheet
        open={certOpen}
        onOpenChange={setCertOpen}
        title="Add a certificate"
        footer={
          <>
            <Button variant="secondary" onClick={() => setCertOpen(false)}>
              Cancel
            </Button>
            <Button
              loading={saver.busy === 'certAdd'}
              onClick={() => {
                const f = new FormData()
                f.append('name', cert.name)
                f.append('issuer', cert.issuer)
                f.append('issuedOn', cert.issuedOn)
                if (certFile) f.append('file', certFile)
                saver
                  .run(
                    'certAdd',
                    '/api/candidate/certificates',
                    { method: 'POST', body: f },
                    'Certificate added.',
                  )
                  .then(reload)
              }}
            >
              Add certificate
            </Button>
          </>
        }
      >
        <div className="space-y-lg">
          {saver.errors.certAdd && (
            <p role="alert" className="text-body-sm text-danger">
              {saver.errors.certAdd}
            </p>
          )}
          <Field label="Certificate name">
            {(p) => (
              <Input {...p} value={cert.name} onChange={(e) => setCert({ ...cert, name: e.target.value })} />
            )}
          </Field>
          <Field label="Issued by">
            {(p) => (
              <Input
                {...p}
                value={cert.issuer}
                onChange={(e) => setCert({ ...cert, issuer: e.target.value })}
              />
            )}
          </Field>
          <Field label="Issued on">
            {(p) => (
              <Input
                {...p}
                type="date"
                value={cert.issuedOn}
                onChange={(e) => setCert({ ...cert, issuedOn: e.target.value })}
              />
            )}
          </Field>
          <Field label="File (optional)" helper="PDF, JPG or PNG up to 5 MB.">
            {(p) => (
              <input
                {...p}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => setCertFile(e.target.files?.[0] ?? null)}
                className="block w-full text-body-sm"
              />
            )}
          </Field>
        </div>
      </Sheet>
    </div>
  )
}

/** Saves the changed text blocks one after another, stopping at the first error so the text stays put. */
function StoryActions({
  keys,
  story,
  initial,
  saver,
  limits,
  onCancel,
}: {
  keys: ('whatIBring' | 'projectProud' | 'myJourney')[]
  story: Record<'whatIBring' | 'projectProud' | 'myJourney', string>
  initial: Record<'whatIBring' | 'projectProud' | 'myJourney', string>
  saver: ReturnType<typeof useSaver>
  limits: Partial<Record<'whatIBring' | 'projectProud' | 'myJourney', number>>
  onCancel: () => void
}) {
  const changed = keys.filter((k) => story[k] !== initial[k])
  const tooLong = keys.some((k) => story[k].length > (limits[k] ?? Infinity))
  return (
    <EditorActions
      onCancel={onCancel}
      busy={changed.includes(saver.busy as never)}
      disabled={!changed.length || tooLong}
      onSave={async () => {
        for (const block of changed) {
          const ok = await saver.run(block, '/api/candidate/me', {
            method: 'PATCH',
            json: { block, value: story[block] },
          })
          if (!ok) return
        }
        location.reload()
      }}
    />
  )
}
