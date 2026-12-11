'use client'

import { useState } from 'react'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { NOTIFY_CATEGORIES, type NotifyPrefs } from '@/lib/notify-prefs'

/** Category by channel toggles. Account and security notices always reach the person. */
export function NotificationPrefs({ initial }: { initial: NotifyPrefs }) {
  const [prefs, setPrefs] = useState(initial)
  const toast = useToast()
  const save = async (key: keyof NotifyPrefs, channel: 'inapp' | 'email', v: boolean) => {
    const next = { ...prefs[key], [channel]: v }
    setPrefs((p) => ({ ...p, [key]: next }))
    const r = await api('/api/notifications/preferences', { method: 'PATCH', json: { [key]: next } })
    if (r.error) {
      setPrefs((p) => ({ ...p, [key]: { ...next, [channel]: !v } }))
      return toast.show(r.error.message, { tone: 'error' })
    }
    toast.show('Notification preferences saved.')
  }
  return (
    <div>
      <table className="w-full text-left text-body-sm">
        <caption className="sr-only">Notification preferences</caption>
        <thead>
          <tr className="border-b border-outline text-label-sm text-text-secondary">
            <th scope="col" className="py-sm font-medium">
              What
            </th>
            <th scope="col" className="w-20 py-sm text-center font-medium">
              In MIYO
            </th>
            <th scope="col" className="w-20 py-sm text-center font-medium">
              Email
            </th>
          </tr>
        </thead>
        <tbody>
          {NOTIFY_CATEGORIES.map((c) => (
            <tr key={c.key} className="border-b border-outline last:border-0">
              <th scope="row" className="py-sm pr-md font-normal">
                <span className="block font-medium text-on-surface">{c.label}</span>
                <span className="block text-text-secondary">{c.help}</span>
              </th>
              {(['inapp', 'email'] as const).map((ch) => (
                <td key={ch} className="py-sm text-center">
                  <label className="inline-flex h-11 w-11 cursor-pointer items-center justify-center">
                    <input
                      type="checkbox"
                      className="h-5 w-5 accent-primary"
                      checked={prefs[c.key][ch]}
                      onChange={(e) => save(c.key, ch, e.target.checked)}
                      aria-label={`${c.label}: ${ch === 'inapp' ? 'in MIYO' : 'email'}`}
                    />
                  </label>
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-sm text-body-sm text-text-secondary">
        Account and security notices always reach you. Email isn&apos;t sent during the beta; we keep your
        choice for when it starts.
      </p>
    </div>
  )
}
