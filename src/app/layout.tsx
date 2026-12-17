import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/manrope/wght.css'
import '@fontsource-variable/dm-sans/wght.css'
import './globals.css'
import { OfflineBanner } from '@/components/shell/OfflineBanner'

// Fonts are self-hosted from @fontsource-variable (OFL): no build-time fetch, and the latin-ext
// subset carries the rupee sign. Arabic and Devanagari names fall back to the platform sans.

export const metadata: Metadata = {
  title: { default: 'MIYO Global', template: '%s · MIYO Global' },
  description: 'Video pitches, blind-first matching and verified companies for hiring in India and the UAE.',
  robots: { index: false, follow: false },
}

export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="min-h-screen bg-surface font-body text-on-surface antialiased">
        {children}
        <OfflineBanner />
      </body>
    </html>
  )
}
