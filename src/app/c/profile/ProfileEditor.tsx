'use client'

import { useState } from 'react'
import { Plus, Trash2, X } from '@/components/icons'
import { Button, LinkButton } from '@/components/ui/Button'
import { Chip, SkillBadge, StatusChip } from '@/components/ui/Chips'
import { Checkbox, CurrencyInput, Field, Input, Select, Textarea } from '@/components/ui/Field'
import { Card, Meter } from '@/components/ui/Misc'
import { Sheet } from '@/components/ui/Sheet'
import { flashNext } from '@/components/ui/Toast'
import { api } from '@/lib/api'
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
  pitch: { status: string; durationSec: number } | null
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

function TextBlock({
  title,
  block,
  value,
  max,
  empty,
  saver,
}: {
  title: string
  block: string
  value: string
  max: number
  empty: string
  saver: ReturnType<typeof useSaver>
}) {
  const [v, setV] = useState(value)
  return (
    <Card>
      <h2 className="text-title-md text-on-surface">{title}</h2>
      {!value && <p className="mt-1 text-body-sm text-text-secondary">{empty}</p>}
      <Field label={title} error={saver.errors[block]} counter={{ value: v.length, max }} className="mt-3">
        {(p) => (
          <Textarea
            {...p}
            value={v}
            onChange={(e) => setV(e.target.value)}
            rows={block === 'myJourney' ? 5 : 4}
          />
        )}
      </Field>
      <div className="mt-3 flex justify-end">
        <Button
          variant="primary"
          size="sm"
          disabled={v === value || v.length > max}
          loading={saver.busy === block}
          onClick={() =>
            saver
              .run(block, '/api/candidate/me', { method: 'PATCH', json: { block, value: v } })
              .then((ok) => ok && location.reload())
          }
        >
          Save
        </Button>
      </div>
    </Card>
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
  const [b, setB] = useState({ ...data.basics, payAmount: String(data.basics.payAmount) })
  const [headline, setHeadline] = useState(data.headline)
  const [priv, setPriv] = useState({
    phone: data.phone,
    linkedinUrl: data.linkedinUrl,
    portfolioUrl: data.portfolioUrl,
    hideMedia: data.hideMedia,
  })
  const [fileErr, setFileErr] = useState<string | null>(null)
  const upload = async (kind: 'resume' | 'photo', f: File | undefined) => {
    if (!f) return
    setFileErr(null)
    const form = new FormData()
    form.set('kind', kind)
    form.set('file', f)
    const res = await fetch('/api/candidate/files', { method: 'POST', body: form })
    if (res.ok) return location.reload()
    const b = (await res.json().catch(() => null)) as { error?: { message?: string } } | null
    setFileErr(b?.error?.message ?? 'The upload did not finish. Check your connection and try again.')
  }
  const [skills, setSkills] = useState(data.skills)
  const [pick, setPick] = useState('')
  const [expOpen, setExpOpen] = useState<null | Partial<Exp>>(null)
  const [certOpen, setCertOpen] = useState(false)
  const [cert, setCert] = useState({ name: '', issuer: '', issuedOn: '' })
  const [certFile, setCertFile] = useState<File | null>(null)
  const [pauseOpen, setPauseOpen] = useState(false)
  const reload = (ok: boolean) => ok && location.reload()
  const [vLabel, vTone] = VIS[data.visibility] ?? VIS.DRAFT

  return (
    <div className="grid gap-4 lg:grid-cols-2 lg:items-start lg:[&>*:first-child]:col-span-2">
      <Card>
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-headline text-headline-lg-mobile text-primary">{data.name}</h1>
            <p className="text-body-sm text-text-secondary">
              Companies see your first name and last initial until you accept a match.
            </p>
          </div>
          <StatusChip tone={vTone}>{vLabel}</StatusChip>
        </div>
        <div className="mt-4">
          <div className="flex items-baseline justify-between text-body-sm">
            <span className="text-on-surface">Profile strength</span>
            <span className="font-mono text-on-surface">{strength.score}%</span>
          </div>
          <div className="mt-1.5">
            <Meter value={strength.score} label="Profile strength" />
          </div>
          {strength.next && <p className="mt-2 text-body-sm text-on-surface">{strength.next}</p>}
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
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
            {(p) => <Input {...p} value={b.city} onChange={(e) => setB({ ...b, city: e.target.value })} />}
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
              {['ONSITE', 'HYBRID', 'REMOTE'].map((m) => (
                <Checkbox
                  key={m}
                  label={m[0] + m.slice(1).toLowerCase()}
                  checked={b.workModes.includes(m)}
                  onChange={(e) =>
                    setB({
                      ...b,
                      workModes: e.target.checked ? [...b.workModes, m] : b.workModes.filter((x) => x !== m),
                    })
                  }
                />
              ))}
            </div>
          </fieldset>
        </div>
        <div className="mt-3 flex flex-wrap justify-end gap-2">
          <LinkButton href="/c/profile/preview" variant="secondary" size="sm">
            Preview as a company
          </LinkButton>
          <Button
            size="sm"
            loading={saver.busy === 'basics'}
            onClick={async () => {
              const ok1 =
                headline === data.headline ||
                (await saver.run('headline', '/api/candidate/me', {
                  method: 'PATCH',
                  json: { block: 'headline', value: headline },
                }))
              const ok2 =
                ok1 &&
                (await saver.run('basics', '/api/candidate/me', {
                  method: 'PATCH',
                  json: { block: 'basics', value: { ...b, payAmount: Number(b.payAmount) } },
                }))
              reload(!!ok2)
            }}
          >
            Save
          </Button>
        </div>
      </Card>

      <Card>
        <h2 className="text-title-md text-on-surface">Pitch</h2>
        {data.pitch ? (
          <p className="mt-1 text-body-md text-on-surface">
            Version status: {data.pitch.status.toLowerCase().replace('_', ' ')} ·{' '}
            <span className="font-mono">{data.pitch.durationSec}s</span>
          </p>
        ) : (
          <p className="mt-1 text-body-md text-on-surface">
            Record your 60-second pitch. Companies see it before your name.
          </p>
        )}
        <div className="mt-3">
          <LinkButton href="/c/pitch" variant="secondary" size="sm">
            {data.pitch ? 'Record a new pitch' : 'Record my pitch'}
          </LinkButton>
        </div>
      </Card>

      <TextBlock
        title="What I bring"
        block="whatIBring"
        value={data.whatIBring}
        max={400}
        empty="Two or three sentences on what you are best at."
        saver={saver}
      />
      <TextBlock
        title="A project I'm proud of"
        block="projectProud"
        value={data.projectProud}
        max={400}
        empty="Add one project with a number in it. Companies read this right after your video."
        saver={saver}
      />
      <TextBlock
        title="My journey"
        block="myJourney"
        value={data.myJourney}
        max={600}
        empty="How you got here, in a few lines."
        saver={saver}
      />

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-title-md text-on-surface">Experience</h2>
          <Button variant="secondary" size="sm" onClick={() => setExpOpen({ kind: 'JOB' })}>
            <Plus size={16} strokeWidth={1.5} /> Add
          </Button>
        </div>
        <p className="mt-1 text-body-sm text-text-secondary">
          Employer names stay hidden until a match. Companies see your descriptor instead.
        </p>
        <ul className="mt-3 divide-y divide-outline">
          {data.experiences.map((e) => (
            <li key={e.id} className="flex items-start justify-between gap-3 py-3">
              <div>
                <p className="font-semibold text-on-surface">{e.title}</p>
                <p className="text-body-sm text-text-secondary">
                  {e.org} · shown as &ldquo;{e.orgDescriptor}&rdquo;
                </p>
                <p className="font-mono text-body-sm text-text-secondary">
                  {e.startDate} to {e.endDate || 'now'}
                </p>
              </div>
              <div className="flex shrink-0 gap-1">
                <Button variant="ghost" size="sm" onClick={() => setExpOpen(e)}>
                  Edit
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${e.title}`}
                  onClick={() =>
                    saver
                      .run('exp', `/api/candidate/experience/${e.id}`, { method: 'DELETE' }, 'Removed.')
                      .then(reload)
                  }
                >
                  <Trash2 size={16} strokeWidth={1.5} />
                </Button>
              </div>
            </li>
          ))}
          {!data.experiences.length && (
            <li className="py-3 text-body-sm text-on-surface">
              Add your current job so companies see where your skills come from.
            </li>
          )}
        </ul>
      </Card>

      <Card>
        <h2 className="text-title-md text-on-surface">Skills</h2>
        <ul className="mt-3 space-y-2">
          {skills.map((s, i) => (
            <li key={s.skillId} className="flex flex-wrap items-center gap-2">
              {s.verifiedBy !== 'NONE' ? (
                <SkillBadge
                  name={s.name}
                  source={s.examScore ? `Exam ${s.examScore}` : 'Checked by MIYO desk'}
                />
              ) : (
                <Chip>{s.name}</Chip>
              )}
              <Select
                aria-label={`${s.name} level`}
                className="h-9 w-40"
                value={s.level}
                onChange={(e) =>
                  setSkills(skills.map((k, j) => (j === i ? { ...k, level: Number(e.target.value) } : k)))
                }
              >
                {[1, 2, 3, 4, 5].map((l) => (
                  <option key={l} value={l}>
                    {l} {SKILL_LEVEL_LABEL[l]}
                  </option>
                ))}
              </Select>
              {s.hasExam && s.verifiedBy === 'NONE' && (
                <a href="/c/assessments" className="text-body-sm text-primary underline">
                  Take exam
                </a>
              )}
              <button
                aria-label={`Remove ${s.name}`}
                className="ml-auto flex h-9 w-9 items-center justify-center text-text-secondary"
                onClick={() => setSkills(skills.filter((_, j) => j !== i))}
              >
                <X size={16} strokeWidth={1.5} />
              </button>
            </li>
          ))}
        </ul>
        {skills.length < 8 && (
          <div className="mt-3 flex gap-2">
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
        {saver.errors.skills && <p className="mt-2 text-body-sm text-danger">{saver.errors.skills}</p>}
        <div className="mt-3 flex justify-end">
          <Button
            size="sm"
            loading={saver.busy === 'skills'}
            onClick={() =>
              saver
                .run('skills', '/api/candidate/skills', {
                  method: 'PUT',
                  json: skills.map(({ skillId, level, years }) => ({ skillId, level, years })),
                })
                .then(reload)
            }
          >
            Save skills
          </Button>
        </div>
      </Card>

      <Card>
        <div className="flex items-center justify-between">
          <h2 className="text-title-md text-on-surface">Certificates</h2>
          <Button variant="secondary" size="sm" onClick={() => setCertOpen(true)}>
            <Plus size={16} strokeWidth={1.5} /> Add
          </Button>
        </div>
        <ul className="mt-3 divide-y divide-outline">
          {data.certificates.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 py-2">
              <div>
                <p className="text-body-md text-on-surface">{c.name}</p>
                <p className="text-body-sm text-text-secondary">
                  {c.issuer} · <span className="font-mono">{c.issuedOn}</span>
                </p>
              </div>
              <div className="flex items-center gap-2">
                <StatusChip
                  tone={c.status === 'VERIFIED' ? 'success' : c.status === 'REJECTED' ? 'danger' : 'info'}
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
                      .run('cert', `/api/candidate/certificates/${c.id}`, { method: 'DELETE' }, 'Removed.')
                      .then(reload)
                  }
                >
                  <Trash2 size={16} strokeWidth={1.5} />
                </Button>
              </div>
            </li>
          ))}
          {!data.certificates.length && (
            <li className="py-2 text-body-sm text-on-surface">
              Add a certificate to show a skill without an exam.
            </li>
          )}
        </ul>
      </Card>

      <Card>
        <h2 className="text-title-md text-on-surface">Scores you show</h2>
        <ul className="mt-2 divide-y divide-outline">
          {data.assessments.map((a) => {
            const locked = a.status !== 'SCORED' || a.expired
            return (
              <li key={a.id} className="flex items-center justify-between gap-3 py-2">
                <span className="text-body-md text-on-surface">
                  {a.label} <span className="font-mono">{a.score}</span>
                  {a.expired && (
                    <span className="ml-2 text-body-sm text-text-secondary">
                      Expired. Retake to show it again.
                    </span>
                  )}
                  {!a.expired && a.status !== 'SCORED' && (
                    <span className="ml-2 text-body-sm text-text-secondary">
                      Pending review by the MIYO desk.
                    </span>
                  )}
                </span>
                <Checkbox
                  label="Show"
                  checked={a.published && !a.expired}
                  disabled={locked}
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
            <li className="py-2 text-body-sm text-on-surface">
              No scores yet. Exams and the AI interview are in Assessments.
            </li>
          )}
        </ul>
      </Card>

      <Card>
        <h2 className="text-title-md text-on-surface">Private details</h2>
        <p className="mt-1 text-body-sm text-text-secondary">
          Shared only with a company after you accept its match.
        </p>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <Field label="Phone" error={saver.errors.private}>
            {(p) => (
              <Input
                {...p}
                value={priv.phone}
                onChange={(e) => setPriv({ ...priv, phone: e.target.value })}
                inputMode="tel"
                className="font-mono"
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
        </div>
        <div className="mt-3">
          <Field label="Portfolio or website (optional)" helper="Shared with your contact details.">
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
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <p className="text-label-lg text-on-surface">Résumé</p>
            <p className="text-body-sm text-text-secondary">
              {data.hasResume ? 'On file. Upload again to replace it.' : 'Not uploaded. PDF, up to 4 MB.'}
            </p>
            <input
              type="file"
              accept="application/pdf"
              aria-label="Upload résumé (PDF)"
              className="mt-2 block w-full text-body-sm"
              onChange={(e) => upload('resume', e.target.files?.[0])}
            />
          </div>
          <div>
            <p className="text-label-lg text-on-surface">Profile photo</p>
            <p className="text-body-sm text-text-secondary">
              {data.hasPhoto ? 'On file. Upload again to replace it.' : 'Optional. JPG or PNG, up to 3 MB.'}
            </p>
            <input
              type="file"
              accept="image/jpeg,image/png"
              aria-label="Upload profile photo"
              className="mt-2 block w-full text-body-sm"
              onChange={(e) => upload('photo', e.target.files?.[0])}
            />
          </div>
        </div>
        {fileErr && (
          <p role="alert" className="mt-2 text-body-sm text-danger">
            {fileErr}
          </p>
        )}
        <div className="mt-3">
          <Checkbox
            label="Text-first review: companies see my transcript, not my photo or video"
            checked={priv.hideMedia}
            onChange={(e) => setPriv({ ...priv, hideMedia: e.target.checked })}
          />
          <p className="text-body-sm text-text-secondary">
            Nobody is judged on looks. This hides your video and photo from every company; your words stay.
          </p>
        </div>
        <div className="mt-3 flex justify-end">
          <Button
            size="sm"
            loading={saver.busy === 'private'}
            onClick={() =>
              saver
                .run('private', '/api/candidate/me', {
                  method: 'PATCH',
                  json: { block: 'private', value: priv },
                })
                .then(reload)
            }
          >
            Save
          </Button>
        </div>
      </Card>

      <Card>
        <h2 className="text-title-md text-on-surface">Visibility</h2>
        {data.visibility === 'PUBLISHED' && (
          <>
            <p className="mt-1 text-body-md text-on-surface">
              Your profile is in company decks. Pausing removes it at once; your matches continue.
            </p>
            <div className="mt-3">
              <Button variant="danger" onClick={() => setPauseOpen(true)}>
                Pause my profile
              </Button>
            </div>
          </>
        )}
        {data.visibility === 'PAUSED' && (
          <>
            <p className="mt-1 text-body-md text-on-surface">
              Your profile is paused. Companies cannot see it.
            </p>
            <div className="mt-3">
              <Button
                variant="primary"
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
            </div>
          </>
        )}
        {(data.visibility === 'DRAFT' || data.visibility === 'IN_REVIEW') && (
          <p className="mt-1 text-body-md text-on-surface">
            Your profile goes live when the MIYO desk approves your pitch and you publish it.
          </p>
        )}
        <p className="mt-3 text-body-sm">
          <a href="/c/settings" className="text-primary underline">
            Blocked companies, data export and account
          </a>
        </p>
      </Card>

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
          <div className="space-y-3">
            {saver.errors.exp && <p className="text-body-sm text-danger">{saver.errors.exp}</p>}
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
            <div className="grid grid-cols-2 gap-3">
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
        <div className="space-y-3">
          {saver.errors.certAdd && <p className="text-body-sm text-danger">{saver.errors.certAdd}</p>}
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
                className="block text-body-sm"
              />
            )}
          </Field>
        </div>
      </Sheet>
    </div>
  )
}
