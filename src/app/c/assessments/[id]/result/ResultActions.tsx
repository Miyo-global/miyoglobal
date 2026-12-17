'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox, Field, Textarea } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import { useToast } from '@/components/ui/Toast'
import { api } from '@/lib/api'

export function PublishToggle({
  id,
  published,
  canPublish,
}: {
  id: string
  published: boolean
  canPublish: boolean
}) {
  const [on, setOn] = useState(published)
  const toast = useToast()
  return (
    <div>
      <Checkbox
        label="Show on my profile"
        checked={on}
        disabled={!canPublish}
        onChange={async (e) => {
          const v = e.target.checked
          setOn(v)
          const r = await api(`/api/assessments/${id}/publish`, { json: { published: v } })
          if (r.error) {
            setOn(!v)
            return toast.show(r.error.message, { tone: 'error' })
          }
          toast.show(v ? 'Companies can now see this score.' : 'Score hidden from companies.')
        }}
      />
      <p className="text-body-sm text-text-secondary">
        {canPublish
          ? on
            ? 'Companies that see your profile can read this score card.'
            : 'Only you and the MIYO desk can see this score.'
          : 'Pending review by the MIYO desk.'}
      </p>
    </div>
  )
}

export function ReviewRequest({ id }: { id: string }) {
  const [open, setOpen] = useState(false)
  const [note, setNote] = useState('')
  const toast = useToast()
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Request a human review
      </Button>
      <Sheet
        open={open}
        onOpenChange={setOpen}
        title="Request a human review"
        description="A MIYO recruiter rereads your answers and can change the score. The score is hidden from companies until then."
        footer={
          <>
            <Button variant="secondary" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={async () => {
                const r = await api(`/api/assessments/${id}/human-review`, { json: { note } })
                if (r.error) return toast.show(r.error.message, { tone: 'error' })
                window.location.reload()
              }}
            >
              Send request
            </Button>
          </>
        }
      >
        <Field label="Note (optional)" counter={{ value: note.length, max: 300 }}>
          {(p) => (
            <Textarea
              {...p}
              value={note}
              maxLength={300}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
            />
          )}
        </Field>
      </Sheet>
    </>
  )
}
