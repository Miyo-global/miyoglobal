'use client'

import { Printer } from '@/components/icons'
import { Button } from '@/components/ui/Button'

export function PrintButton() {
  return (
    <Button variant="secondary" onClick={() => window.print()}>
      <Printer size={16} strokeWidth={1.5} /> Print or save as PDF
    </Button>
  )
}
