import { NextResponse } from 'next/server'
import { route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { exportData } from '@/server/services/profile'

export const GET = route(async () => {
  const u = await apiUser('CANDIDATE')
  return new NextResponse(JSON.stringify(await exportData(u.id), null, 2), {
    headers: {
      'content-type': 'application/json',
      'content-disposition': 'attachment; filename="miyo-my-data.json"',
    },
  })
})
