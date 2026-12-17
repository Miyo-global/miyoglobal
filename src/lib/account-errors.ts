/** Plain words for the codes a sign-in can come back with. Anything unknown gets the general line. */
const TEXT: Record<string, string> = {
  access_denied: 'You cancelled at the provider, so nothing changed. Try again or use your email.',
  account_not_linked:
    'An account already uses that email address. Sign in the way you did before, then connect this provider under Account connections.',
  account_already_linked_to_different_user: 'That account is already connected to a different MIYO account.',
  unable_to_get_user_info: 'The provider did not confirm who you are. Try again.',
  email_not_found: 'The provider did not share an email address. Sign up with your email instead.',
  restart: 'Your beta access ran out while you were signing in. Start the sign-in again.',
  state_mismatch: 'That sign-in took too long or was opened in another tab. Start again.',
  state_not_found: 'That sign-in took too long or was opened in another tab. Start again.',
  please_restart_the_process: 'That sign-in took too long or was opened in another tab. Start again.',
  INVALID_EMAIL_OR_PASSWORD: 'That email and password do not match. Check both, or set a new password.',
  INVALID_OTP: 'That code is not right. Check the latest message we sent.',
  PASSWORD_NEEDED:
    'We could not match that password to this address. Use “Forgot password?” to set your own; that confirms the address too.',
  OTP_EXPIRED: 'That code has expired. Ask for a new one.',
  TOO_MANY_ATTEMPTS: 'Too many tries. Wait a few minutes, then ask for a new code.',
  PASSWORD_TOO_SHORT: 'Use at least 12 characters. A few unrelated words work well.',
  PASSWORD_TOO_LONG: 'Use at most 128 characters.',
  INVALID_EMAIL: 'Enter an email address, like name@company.com.',
  SESSION_NOT_FRESH: 'For your safety, sign in again before you change how you sign in.',
  second_factor:
    'MIYO desk accounts need your email, password and authenticator code. Sign in with all three; Google and X sign-in do not open the desk.',
  paused: 'This account is paused by the MIYO desk. Write to beta@miyoglobal.com.',
  INVALID_CODE: 'That code is not right. Use the current code from your authenticator app.',
  INVALID_TWO_FACTOR_COOKIE: 'That sign-in took too long. Sign in again.',
  INVALID_BACKUP_CODE: 'That backup code is not right, or it was used already.',
  FAILED_TO_UNLINK_LAST_ACCOUNT: 'This is your only way to sign in. Connect another one first.',
}

export function accountErrorText(code: string | null | undefined) {
  if (!code) return null
  return TEXT[code] ?? 'That did not work. Try again in a moment.'
}

/** Where a verified sign-in lands: the hiring app in the verified workspace, or the account page to finish setup. */
export const enterHref = (next?: string | null) =>
  `/api/account/enter${next ? `?next=${encodeURIComponent(next)}` : ''}`
