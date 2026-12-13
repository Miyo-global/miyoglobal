import "server-only";

/** Candidate "Continue with Google": the site runs the OAuth code flow; the confirmed email signs in or creates the candidate account. */
export const googleEnabled = () => Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
export const GOOGLE_STATE_COOKIE = "mg_google_state";
export const GOOGLE_NEXT_COOKIE = "mg_google_next";

/** A same-site path to land on after sign-in; anything else (absolute or protocol-relative URLs) is dropped. */
export const safeNext = (n: unknown) => (typeof n === "string" && /^\/(?![/\\])/.test(n) && n.length <= 300 ? n : null);
export const loginUrl = (next: string) => `/candidate/login?next=${encodeURIComponent(next)}`;
export const googleRedirectUri = (origin: string) => `${origin}/api/auth/callback/google`;

export function googleAuthUrl(origin: string, state: string) {
  const q = new URLSearchParams({
    client_id: process.env.GOOGLE_CLIENT_ID!,
    redirect_uri: googleRedirectUri(origin),
    response_type: "code",
    scope: "openid email profile",
    state,
    prompt: "select_account",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${q}`;
}

/** Exchanges the code with Google over TLS; the id_token in that direct response is trusted without signature checks (OIDC Core 3.1.3.7). */
export async function googleIdentity(origin: string, code: string): Promise<{ email: string; name: string } | null> {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: googleRedirectUri(origin),
      grant_type: "authorization_code",
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  const tokens = (await res?.json().catch(() => null)) as { id_token?: string } | null;
  if (!res?.ok || !tokens?.id_token) return null;
  try {
    const claims = JSON.parse(Buffer.from(tokens.id_token.split(".")[1], "base64url").toString()) as {
      aud?: string;
      iss?: string;
      exp?: number;
      email?: string;
      email_verified?: boolean;
      name?: string;
    };
    const issuerOk = claims.iss === "https://accounts.google.com" || claims.iss === "accounts.google.com";
    if (!issuerOk || claims.aud !== process.env.GOOGLE_CLIENT_ID || !claims.exp || claims.exp * 1000 < Date.now()) return null;
    if (!claims.email || claims.email_verified !== true) return null;
    return { email: claims.email, name: claims.name?.trim() || claims.email.split("@")[0] };
  } catch {
    return null;
  }
}
