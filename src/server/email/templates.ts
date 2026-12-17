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
  const paras = m.body
    .split(/\n{2,}/)
    .map(
      (p) =>
        `<p style="margin:0 0 16px;font-size:16px;line-height:24px;color:#1c2333">${esc(p).replace(/\n/g, '<br>')}</p>`,
    )
    .join('')
  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(m.subject)}</title></head>
<body style="margin:0;padding:0;background:#f7f5f0;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f7f5f0;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e3ded3;border-radius:8px;overflow:hidden">
<tr><td style="background:#0f1e3d;padding:20px 28px;color:#ffffff;font-size:20px;font-weight:bold;letter-spacing:1px">MIYO <span style="color:#c9a45c;font-weight:normal">Global</span></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 16px;font-size:22px;line-height:28px;color:#0f1e3d;font-family:Georgia,serif">${esc(m.heading)}</h1>
${paras}
${url ? `<p style="margin:24px 0 0"><a href="${esc(url)}" style="display:inline-block;background:#0f1e3d;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:6px;font-size:16px">${esc(m.cta ?? 'Open MIYO')}</a></p>` : ''}
</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #e3ded3;font-size:13px;line-height:18px;color:#5b6272">MIYO Global. You get this because you have a MIYO account. Change email settings in Settings.</td></tr>
</table></td></tr></table></body></html>`
  return { to: m.to, subject: m.subject, text, html }
}
