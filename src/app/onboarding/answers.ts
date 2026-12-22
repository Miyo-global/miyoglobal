import { CandidateStep1, CandidateStep2, CandidateStep3 } from '@/lib/schemas/onboarding'

export type SkillPick = { skillId: string; name: string; hasExam: boolean; level: number; years: number }
export type CatalogSkill = { id: string; name: string; category: string; hasExam: boolean }
export type Answers = {
  firstName: string
  lastName: string
  currentTitle: string
  roleFamily: string
  yearsExperience: string
  city: string
  country: string
  openTo: string
  skills: SkillPick[]
  payAmount: string
  payCurrency: string
  noticePeriodDays: string
  workModes: string[]
}

export const SCREENS = [
  { group: 0, label: 'Name', question: "What's your name?", fields: ['firstName', 'lastName'] },
  {
    group: 0,
    label: 'Work',
    question: 'What work do you do?',
    fields: ['currentTitle', 'roleFamily', 'yearsExperience'],
  },
  {
    group: 0,
    label: 'Location',
    question: 'Where do you live, and where would you work?',
    fields: ['city', 'country', 'openTo'],
  },
  { group: 1, label: 'Skills', question: 'Which skills do you use at work?', fields: ['skills'] },
  { group: 2, label: 'Pay', question: 'What pay do you expect?', fields: ['payAmount', 'payCurrency'] },
  {
    group: 2,
    label: 'Availability',
    question: 'When could you start, and how do you want to work?',
    fields: ['noticePeriodDays', 'workModes'],
  },
]

export const screenOf = (field: string) => SCREENS.findIndex((s) => s.fields.includes(field))
export const firstScreen = (group: number) => SCREENS.findIndex((s) => s.group === group)

export const FIELD_NAME: Record<string, string> = {
  firstName: 'first name',
  lastName: 'last name',
  currentTitle: 'current title',
  roleFamily: 'role family',
  yearsExperience: 'years of experience',
  city: 'city',
  country: 'country',
  openTo: 'where you are open to work',
  skills: 'at least one skill',
  payAmount: 'expected pay',
  noticePeriodDays: 'notice period',
  workModes: 'work modes',
}

export const GROUP_NAME = [
  'Your name, work and location',
  'Your skills',
  'Your pay, notice period and work modes',
]

export const COUNTRY: Record<string, string> = { IN: 'India', AE: 'the UAE' }
export const WORK_MODE_OPTIONS = [
  { value: 'ONSITE', label: 'Onsite' },
  { value: 'HYBRID', label: 'Hybrid' },
  { value: 'REMOTE', label: 'Remote' },
]
export const noticeLabel = (days: number) => (days === 0 ? 'Immediate' : `${days} days`)

export function payload(a: Answers, group: number) {
  if (group === 0)
    return {
      firstName: a.firstName,
      lastName: a.lastName,
      currentTitle: a.currentTitle,
      roleFamily: a.roleFamily,
      yearsExperience: a.yearsExperience.trim() || undefined,
      city: a.city,
      country: a.country,
      openTo: a.openTo,
    }
  if (group === 1) return { skills: a.skills.map(({ skillId, level, years }) => ({ skillId, level, years })) }
  return {
    payAmount: a.payAmount === '' ? NaN : Number(a.payAmount),
    payCurrency: a.payCurrency,
    noticePeriodDays: a.noticePeriodDays === '' ? -1 : Number(a.noticePeriodDays),
    workModes: a.workModes,
  }
}

export function issues(a: Answers, group: number) {
  const p = payload(a, group)
  const schema = [CandidateStep1, CandidateStep2, CandidateStep3][group]
  const probes = group === 2 ? [p, { ...p, noticePeriodDays: 0, workModes: ['REMOTE'] }] : [p]
  const out: Record<string, string> = {}
  for (const probe of probes)
    for (const i of schema.safeParse(probe).error?.issues ?? []) out[String(i.path[0])] ??= i.message
  return out
}

export function rolesSeen(a: Answers) {
  if (!a.country) return null
  const open = a.openTo === 'BOTH' ? ['IN', 'AE'] : [a.openTo]
  return ['IN', 'AE']
    .filter((c) => c === a.country || open.includes(c))
    .map((c) => COUNTRY[c])
    .join(' and ')
}
