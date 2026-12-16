import { NextResponse } from 'next/server'
import { accountAuth } from '@/server/accounts/auth'

export const dynamic = 'force-dynamic'

async function handle(req: Request) {
  const auth = accountAuth()
  if (!auth)
    return NextResponse.json(
      { code: 'ACCOUNTS_CLOSED', message: 'Account sign-in is not open on this build yet.' },
      { status: 503 },
    )
  return auth.handler(req)
}

export { handle as GET, handle as POST }
