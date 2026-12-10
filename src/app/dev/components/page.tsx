import { notFound } from 'next/navigation'
import { Gallery } from './Gallery'

export const metadata = { title: 'Components' }

export default function Page() {
  if (process.env.DEMO_TOOLS_ENABLED !== 'true') notFound()
  return <Gallery serverNow={new Date().toISOString()} />
}
