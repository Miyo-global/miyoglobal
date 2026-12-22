'use client'

/** Unfinished onboarding answers stay in this tab only; the next person to sign in must not see them. */
export function clearOnboardingAnswers() {
  for (const k of Object.keys(sessionStorage))
    if (k.startsWith('miyo_onboarding')) sessionStorage.removeItem(k)
}

export function LogoutLink({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        await fetch('/api/auth/logout', { method: 'POST' })
        clearOnboardingAnswers()
        window.location.href = '/login'
      }}
    >
      {children}
    </button>
  )
}
