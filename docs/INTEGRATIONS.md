# Integrations

## Contact form (`/api/contact`)

Sends with ZeptoMail (`src/server/mail.ts`). Set `ZEPTOMAIL_API_URL`, `ZEPTOMAIL_API_TOKEN`, `ZEPTOMAIL_BOUNCE_ADDRESS`, `EMAIL_FROM_ADDRESS`, `EMAIL_FROM_NAME` and `CONTACT_TO_EMAIL`. `EMAIL_REPLY_TO` is the fallback reply address for mail with no visitor. Requests are same-origin only, honeypot-protected, capped at 64KB and limited to 5 per IP per 10 minutes (stored in `contact_rate_limit`).

## Referrals (`/api/referral`, `/api/jobs`)

The browser never talks to Google Apps Script. The server adds a shared secret and forwards to `REFERRAL_SCRIPT_URL`.

Resumes are limited to 3MB because Vercel functions accept request bodies up to 4.5MB and the file travels as base64.

Add this check at the top of `doGet` and `doPost` in the Apps Script project, and store the same value in Script Properties as `REFERRAL_SCRIPT_SECRET`:

```js
function authorized_(secret) {
  return secret && secret === PropertiesService.getScriptProperties().getProperty('REFERRAL_SCRIPT_SECRET');
}

function doGet(e) {
  if (!authorized_(e.parameter.secret)) {
    return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: 'unauthorized' })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doPost(e) {
  var data = JSON.parse(e.postData.contents);
  if (!authorized_(data.secret)) {
    return ContentService.createTextOutput(JSON.stringify({ status: 'error', message: 'unauthorized' })).setMimeType(ContentService.MimeType.JSON);
  }
}
```

Keep the existing logic after each guard. Redeploy the web app as a new version, then rotate the old public URL by creating a new deployment and putting its `/exec` URL in `REFERRAL_SCRIPT_URL`.

## ATS link (staging only)

Set `ATS_URL` (e.g. `https://ats-staging.miyoglobal.com`) and `ATS_SITE_SECRET` (the same value as the ATS's site secret) on staging only. Never set them on production; with `ATS_URL` unset nothing below runs. Code: `src/server/ats.ts`.

- Jobs: `fetchJobs()` reads `{ATS_URL}/api/site/jobs` (cached 5 minutes) instead of the sheet, and sample roles are not mixed in. The ATS `contractType` feeds the type filter.
- `/api/candidate` and `/api/referral` validate as usual, then POST to `{ATS_URL}/api/site/intake`, signed with `x-site-timestamp` and `x-site-signature` (hex HMAC-SHA256 of `${timestamp}.${body}`). No email, sheet write or site database row (the ATS rate-limits). The response has `mode: "ats"`; the ATS's 409 (already applied) and 410 (role closed) messages are shown to the visitor, other failures get the usual generic error.

## Media (Cloudflare R2)

Set `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` and `R2_PUBLIC_BUCKET`. Uploads go through the S3 API. With `NEXT_PUBLIC_MEDIA_URL` set, images load from that host and it is added to the CSP; otherwise they are served from `/media/[key]`. `R2_PRIVATE_BUCKET` is reserved and unused. Uploads are capped at 4MB because Vercel functions accept bodies up to 4.5MB.

## Scheduled publishing

`.github/workflows/publish-cron.yml` calls `GET /api/cron/publish` every 5 minutes with `Authorization: Bearer ${CRON_SECRET}` (repo secret `CRON_SECRET`, same value as Vercel). `vercel.json` also runs it daily, because Vercel Hobby rejects more frequent crons; on Pro, change that schedule to `*/5 * * * *` and delete the workflow. Due posts become published, get an audit row, and trigger revalidation and IndexNow.

## IndexNow

Set `INDEXNOW_KEY` to any 8-128 character alphanumeric string. The key is served at `/indexnow-key.txt`, and the post URL and `/blog` are submitted on publish. To submit the marketing pages, see `docs/SEO.md`.
