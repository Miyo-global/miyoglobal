/**
 * Transactional email. One layout for every message: MIYO wordmark on navy, the message in plain words, one
 * link back to the page. A plain-text copy goes with every HTML copy. Only verified people ever get these.
 */
export type Mail = { to: string; subject: string; text: string; html: string }

/** Notification kinds that also go out by email, and the template name recorded on each delivery. */
export const EMAIL_TEMPLATES: Record<string, string> = {
  WELCOME: 'welcome',
  PITCH_REVIEWED: 'pitch-decision',
  VERIFICATION_DECIDED: 'company-verification',
  VERIFICATION_TO_REVIEW: 'desk-verification-queue',
  SELECT_BRIEF_RECEIVED: 'brief-received',
  INVOICE_ISSUED: 'invoice-issued',
  PAYMENT_CONFIRMED: 'payment-confirmed',
  SELECT_STARTED: 'assignment-started',
  SELECT_PERMISSION_ASKED: 'introduction-request',
  MATCH_REQUESTED: 'introduction-request',
  SELECT_SHORTLIST_READY: 'shortlist-ready',
  INTERVIEW_PROPOSED: 'interview-invitation',
  SELECT_INTERVIEW: 'interview-invitation',
  INTERVIEW_CONFIRMED: 'interview-confirmation',
  SELECT_DEADLINE: 'deadline-reminder',
  REFUND_CONFIRMED: 'refund-confirmation',
  TEAM_JOIN_REQUEST: 'team-join-request',
  DATA_REQUEST: 'data-request',
}

/** Mail clients ignore stylesheets and web fonts, so the brand palette is spelled out once here. */
const EMAIL_COLOURS = {
  ink: '#111e30',
  body: '#2a3443',
  muted: '#546173',
  rule: '#e0e5ea',
  cloud: '#f5f7fa',
  white: '#ffffff',
  gold: '#ffce50',
}
const EMAIL_FONT = "'DM Sans', -apple-system, 'Segoe UI', sans-serif"

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

export function layout(m: {
  to: string
  subject: string
  heading: string
  body: string
  link?: string
  cta?: string
}): Mail {
  const base = process.env.ACCOUNT_BASE_URL ?? 'https://beta.miyoglobal.com'
  const url = m.link ? new URL(m.link, base).toString() : null
  const text = [
    m.heading,
    '',
    m.body,
    ...(url ? ['', `${m.cta ?? 'Open MIYO'}: ${url}`] : []),
    '',
    '—',
    'MIYO Global. You get this because you have a MIYO account. Change email settings in Settings.',
  ].join('\n')
  const c = EMAIL_COLOURS
  const paras = m.body
    .split(/\n{2,}/)
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:${c.body}">${esc(p).replace(/\n/g, '<br>')}</p>`,
    )
    .join('')
  // Table layout, inline styles and a system sans stack: the parts of HTML mail every client renders.
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(m.subject)}</title></head>
<body style="margin:0;padding:0;background:${c.cloud};font-family:${EMAIL_FONT}">
<div style="display:none;max-height:0;overflow:hidden">${esc(m.body.split('\n')[0].slice(0, 120))}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${c.cloud};padding:32px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
<tr><td style="padding:0 4px 20px;font-family:${EMAIL_FONT};font-size:18px;font-weight:800;letter-spacing:-0.3px;color:${c.ink}"><span style="display:inline-block;background:${c.ink};color:${c.gold};border-radius:6px;padding:4px 9px">MIYO</span> <span style="color:${c.muted};font-weight:600;font-size:15px">Global</span></td></tr>
<tr><td style="background:${c.white};border:1px solid ${c.rule};border-radius:16px;padding:32px 28px">
<h1 style="margin:0 0 16px;font-family:${EMAIL_FONT};font-size:24px;line-height:30px;font-weight:800;letter-spacing:-0.5px;color:${c.ink}">${esc(m.heading)}</h1>
${paras}
${url ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 0"><tr><td style="background:${c.gold};border-radius:12px"><a href="${esc(url)}" style="display:inline-block;padding:14px 22px;font-family:${EMAIL_FONT};font-size:16px;font-weight:700;color:${c.ink};text-decoration:none">${esc(m.cta ?? 'Open MIYO')} &rarr;</a></td></tr></table><p style="margin:16px 0 0;font-size:13px;line-height:20px;color:${c.muted}">Or paste this link into your browser:<br><a href="${esc(url)}" style="color:${c.ink};word-break:break-all">${esc(url)}</a></p>` : ''}
</td></tr>
<tr><td style="padding:20px 4px 0;font-size:13px;line-height:20px;color:${c.muted}">MIYO Global · Hiring in India and the UAE.<br>You get this because you have a MIYO account. Change email settings in Settings.</td></tr>
</table></td></tr></table></body></html>`
  return { to: m.to, subject: m.subject, text, html }
}
