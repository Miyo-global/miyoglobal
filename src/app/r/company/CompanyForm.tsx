'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'
import { SIZE_BANDS } from '@/lib/types'

export function CompanyForm({
  initial,
  canEdit,
}: {
  initial: { displayName: string; about: string; website: string; city: string; sizeBand: string }
  canEdit: boolean
}) {
  const [f, setF] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const toast = useToast()
  return (
    <form
      className="grid gap-4 sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        const r = await api('/api/company/profile', { method: 'PATCH', json: f })
        setBusy(false)
        if (r.error) setErrors(r.error.fields ?? { about: r.error.message })
        else toast.show('Company profile saved.')
      }}
    >
      <Field label="Name candidates see" error={errors.displayName}>
        {(p) => (
          <Input
            {...p}
            value={f.displayName}
            disabled={!canEdit}
            onChange={(e) => setF({ ...f, displayName: e.target.value })}
          />
        )}
      </Field>
      <Field label="City" error={errors.city}>
        {(p) => (
          <Input
            {...p}
            value={f.city}
            disabled={!canEdit}
            onChange={(e) => setF({ ...f, city: e.target.value })}
          />
        )}
      </Field>
      <Field label="Website">
        {(p) => (
          <Input
            {...p}
            value={f.website}
            disabled={!canEdit}
            onChange={(e) => setF({ ...f, website: e.target.value })}
          />
        )}
      </Field>
      <Field label="Size">
        {(p) => (
          <Select
            {...p}
            value={f.sizeBand}
            disabled={!canEdit}
            onChange={(e) => setF({ ...f, sizeBand: e.target.value })}
          >
            {SIZE_BANDS.map((s) => (
              <option key={s} value={s}>
                {s} people
              </option>
            ))}
          </Select>
        )}
      </Field>
      <Field
        label="About"
        counter={{ value: f.about.length, max: 500 }}
        error={errors.about}
        className="sm:col-span-2"
      >
        {(p) => (
          <Textarea
            {...p}
            value={f.about}
            disabled={!canEdit}
            onChange={(e) => setF({ ...f, about: e.target.value })}
            rows={4}
          />
        )}
      </Field>
      {canEdit && (
        <div className="sm:col-span-2">
          <Button type="submit" loading={busy}>
            Save company profile
          </Button>
        </div>
      )}
    </form>
  )
}
