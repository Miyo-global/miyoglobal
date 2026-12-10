import { chromium } from '@playwright/test'
const [,, who, out, width, ...paths] = process.argv
const b = await chromium.launch({ args: ['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream'] })
const ctx = await b.newContext({ viewport: { width: +width, height: 900 }, timezoneId: 'Asia/Kolkata', permissions: ['camera','microphone'] })
const p = await ctx.newPage()
const errs = []
p.on('console', m => m.type() === 'error' && errs.push(m.text().slice(0,200)))
p.on('pageerror', e => errs.push('PAGEERR ' + String(e).slice(0,300)))
p.on('response', r => r.status() >= 500 && errs.push('5xx ' + r.url()))
if (who !== 'none') {
  await p.goto('http://localhost:3000/login')
  await p.click(`[data-testid="quick-login-${who}"]`)
  await p.waitForURL(u => !u.pathname.startsWith('/login'), { timeout: 20000 })
}
for (const [i, path] of paths.entries()) {
  const r = await p.goto('http://localhost:3000' + path, { waitUntil: 'networkidle' })
  await p.waitForTimeout(400)
  const name = `${out}-${i}-${path.replace(/\W+/g,'_')}.png`
  await p.screenshot({ path: name, fullPage: true })
  console.log(r?.status(), p.url().replace('http://localhost:3000',''), name)
}
console.log('errors:', JSON.stringify(errs.slice(0,8)))
await b.close()
