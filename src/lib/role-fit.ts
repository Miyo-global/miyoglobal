import { WORK_MODE_LABEL, type WorkMode } from './types'
import type { RoleCardView } from './views'

export type RoleFitYou = { city: string; workModes: string[]; noticeDays: number }
export type RoleFitReason = { ok: boolean; text: string }

const list = (xs: string[]) =>
  xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`

export function roleFit(
  role: Pick<RoleCardView, 'skills' | 'fit' | 'city' | 'workMode' | 'noticeMaxDays'>,
  you: RoleFitYou,
): RoleFitReason[] {
  const out: RoleFitReason[] = []
  const required = role.skills.filter((s) => s.required)
  const have = required.filter((s) => s.mine)
  const missing = required.filter((s) => !s.mine).map((s) => s.name)
  const nice = role.skills.filter((s) => !s.required && s.mine).map((s) => s.name)

  if (required.length === 1 && have.length)
    out.push({ ok: true, text: `You have ${have[0].name}, the one required skill` })
  else if (required.length > 1 && have.length)
    out.push({
      ok: true,
      text:
        have.length === required.length
          ? `You have all ${required.length} required skills`
          : `You have ${have.length} of ${required.length} required skills`,
    })
  if (missing.length)
    out.push({
      ok: false,
      text: `${list(missing)} ${missing.length === 1 ? "isn't" : "aren't"} on your profile`,
    })
  if (nice.length)
    out.push({
      ok: true,
      text: `You${have.length ? ' also' : ''} have ${list(nice)}, which would be nice to have`,
    })

  if (role.fit?.band === 'IN_BAND') out.push({ ok: true, text: 'The pay range covers what you asked for' })
  if (role.fit?.band === 'STRETCH')
    out.push({ ok: false, text: 'The top of the range is a little under what you asked for' })
  if (role.fit?.band === 'OUT_OF_BAND')
    out.push({ ok: false, text: 'The top of the range is well under what you asked for' })

  const mode = WORK_MODE_LABEL[role.workMode as WorkMode] ?? role.workMode.toLowerCase()
  if (role.workMode !== 'REMOTE')
    out.push(
      role.city.trim().toLowerCase() === you.city.trim().toLowerCase()
        ? { ok: true, text: `It's in ${role.city}, where you are` }
        : { ok: false, text: `It's in ${role.city} and you're in ${you.city}` },
    )
  out.push(
    you.workModes.includes(role.workMode)
      ? { ok: true, text: `You're open to ${mode} work` }
      : { ok: false, text: `It's ${mode}, which isn't a work mode you picked` },
  )

  const limit =
    role.noticeMaxDays === 0
      ? 'they want someone who can start right away'
      : `their limit is ${role.noticeMaxDays}`
  if (you.noticeDays > role.noticeMaxDays)
    out.push({ ok: false, text: `Your notice is ${you.noticeDays} days and ${limit}` })
  else
    out.push({
      ok: true,
      text:
        you.noticeDays === 0
          ? 'You can start right away'
          : `Your ${you.noticeDays} days' notice is within their limit`,
    })
  return out
}
