import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, type Browser, type Page } from "@playwright/test";

const mails = () =>
  readFileSync("/tmp/miyo-e2e-mock-calls.log", "utf8")
    .split("\n")
    .filter((l) => l.startsWith("ZEPTO "))
    .map((l) => JSON.parse(l.slice(l.indexOf("{"))) as { to: { email_address: { address: string } }[]; textbody: string });

export async function mailTo(address: string, has: RegExp): Promise<string> {
  let found: string | undefined;
  await expect.poll(() => (found = mails().filter((m) => m.to[0].email_address.address === address && has.test(m.textbody)).at(-1)?.textbody), { message: `mail to ${address}` }).toBeTruthy();
  return has.exec(found!)![1];
}

export function totp(base32: string): string {
  const bits = [...base32.replace(/=+$/, "")].map((c) => "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567".indexOf(c).toString(2).padStart(5, "0")).join("");
  const step = Buffer.alloc(8);
  step.writeBigUInt64BE(BigInt(Math.floor(Date.now() / 30_000)));
  const h = createHmac("sha1", Buffer.from(bits.match(/.{8}/g)!.map((x) => parseInt(x, 2)))).update(step).digest();
  return String((h.readUInt32BE(h[19] & 15) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}

export async function enterCode(page: Page, email: string) {
  await page.getByLabel(/^(Email address|Work email)$/).fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  await expect(page.getByLabel("6-digit code")).toBeVisible();
  await page.getByLabel("6-digit code").fill(await mailTo(email, /code is (\d{6})/));
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

/** A separate browser profile that also records console errors and failed requests. */
export async function person(browser: Browser, problems: string[], baseURL: string): Promise<Page> {
  const page = await (await browser.newContext({ baseURL })).newPage();
  page.on("console", (m) => m.type() === "error" && problems.push(`${page.url()}: ${m.text()}`));
  page.on("pageerror", (e) => problems.push(`${page.url()}: ${e.message}`));
  return page;
}

export async function joinDesk(page: Page, email: string) {
  await page.goto(`/login/accept?token=${await mailTo(email, /token=([\w-]+)/)}`);
  await page.getByRole("button", { name: "Accept the invitation" }).click();
  await page.waitForURL(/\/login\/miyodesk/);
  await enterCode(page, email);
  await page.waitForURL(/authenticator/);
  await page.getByRole("button", { name: "Show my setup key" }).click();
  const key = (await page.getByTestId("mfa-key").textContent())!;
  await page.getByLabel(/I have saved these codes/).check();
  await page.getByLabel("6-digit code from your app").fill(totp(key));
  await page.getByRole("button", { name: "Continue" }).click();
  await page.waitForURL(/miyodesk\/dashboard/);
}

/** Opens a confirmation dialog and confirms it. */
export async function confirm(page: Page, label: string, note?: string, confirmLabel = label) {
  await page.getByRole("button", { name: label, exact: true }).first().click();
  const dialog = page.getByRole("dialog");
  if (note) await dialog.getByRole("textbox").fill(note);
  await dialog.getByRole("button", { name: confirmLabel, exact: true }).click();
  await expect(dialog).toBeHidden();
}
