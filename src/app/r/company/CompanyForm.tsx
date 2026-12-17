'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Field, Input, Select, Textarea } from '@/components/ui/Field'
import { useToast } from '@/components/ui/Toast'
import { DefList } from '@/components/ui/Misc'
import { Pencil } from '@/components/icons'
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
  const [editing, setEditing] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const toast = useToast()
  if (!editing)
    return (
      <div>
        <DefList
          items={[
            ['Name candidates see', f.displayName],
            ['City', f.city],
            ['Website', f.website || 'Not added'],
            ['Size', `${f.sizeBand} people`],
            ['About', f.about || 'Not written yet'],
          ]}
        />
        {canEdit ? (
          <Button variant="secondary" className="mt-lg" onClick={() => setEditing(true)}>
            <Pencil aria-hidden /> Edit public details
          </Button>
        ) : (
          <p className="mt-lg text-body-sm text-text-secondary">
            Only the company owner or an admin can edit these details.
          </p>
        )}
      </div>
    )
  return (
    <form
      className="grid gap-lg sm:grid-cols-2"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        const r = await api('/api/company/profile', { method: 'PATCH', json: f })
        setBusy(false)
        if (r.error) setErrors(r.error.fields ?? { about: r.error.message })
        else {
          toast.show('Company profile saved.')
          setEditing(false)
        }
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
        <div className="flex flex-wrap gap-sm sm:col-span-2">
          <Button type="submit" loading={busy}>
            Save company profile
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setF(initial)
              setErrors({})
              setEditing(false)
            }}
          >
            Cancel
          </Button>
        </div>
      )}
    </form>
  )
}
