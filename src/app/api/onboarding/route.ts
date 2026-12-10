import { ok, route } from '@/server/http'
import { apiUser } from '@/server/auth/session'
import { onboardingState } from '@/server/services/onboarding'

export const GET = route(async () => ok(await onboardingState(await apiUser())))
