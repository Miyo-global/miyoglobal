import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readFileSync } from "node:fs";

// The mock sheet (e2e/support/mock-fetch.cjs) serves four open roles (DM101-DM104) and one closed role (DM090).
const mockCalls = () => {
  try {
    return readFileSync("/tmp/miyo-e2e-mock-calls.log", "utf8");
  } catch {
    return "";
  }
};
const pdf = Buffer.from("%PDF-1.4\n%mock cv\n");

const PAGES = ["/", "/staffing-solutions", "/digital-solutions", "/case-studies", "/apply", "/referrals", "/about", "/contact", "/blog", "/privacy-policy", "/terms", "/editorial-policy", "/disclosure"];

test("the Stitch page set answers 200 and the menu links to it", async ({ page, request }) => {
  for (const p of PAGES) expect((await request.get(p)).status(), p).toBe(200);
  for (const p of ["/employers", "/jobs", "/candidates", "/industries", "/insights"]) expect((await request.get(p)).status(), p).toBe(404);
  for (const [from, to] of [["/staffing-solutions.html", "/staffing-solutions"], ["/referrals.html", "/referrals"]]) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status(), from).toBe(308);
    expect(res.headers().location, from).toMatch(new RegExp(`${to}$`));
  }
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Primary" });
  for (const label of ["Home", "Staffing Solutions", "Digital Solutions", "Case Studies", "Apply", "Referrals", "About", "Blog"]) {
    await expect(nav.getByRole("link", { name: label, exact: true })).toBeVisible();
  }
});

test.describe("referrals", () => {
  test("lists every open role from the sheet, never closed roles or hiring-manager emails", async ({ page, request }) => {
    await page.goto("/referrals");
    const list = page.getByRole("list", { name: "Open positions" });
    for (const t of ["Senior Workday Integration Consultant", "Oracle Fusion Finance Consultant", "Data Engineer", "Medical Coder"]) {
      await expect(list.getByText(t).first()).toBeVisible();
    }
    await expect(list.getByText("Closed Role")).toHaveCount(0);
    for (const p of ["/referrals", "/api/jobs"]) {
      const body = await (await request.get(p)).text();
      expect(body, p).not.toContain("hm-private");
      expect(body, p).not.toContain("s3cret");
    }
  });

  test("the policy PDF is linked and served", async ({ page, request }) => {
    await page.goto("/referrals");
    const pdfRes = await request.get("/documents/MIYO_Global_Referral_Policy_2026.pdf");
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()["content-type"]).toContain("pdf");
    await page.getByRole("button", { name: /full policy/i }).first().click();
    const dialog = page.getByRole("dialog", { name: /Referral Policy/ });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator('a[href*="MIYO_Global_Referral_Policy_2026.pdf"]').first()).toBeVisible();
  });

  test("a share link preselects the role and the referral submits", async ({ page }) => {
    await page.goto("/referrals?job=DM101");
    await expect(page.getByRole("dialog", { name: /Workday/ })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByText("ID DM101").first()).toBeVisible();
    await page.getByRole("checkbox", { name: /acknowledge/i }).check();
    await page.getByLabel("Name", { exact: true }).fill("Robin Referrer");
    await page.getByLabel("Email", { exact: true }).fill("robin@example.com");
    await page.getByLabel("Phone (10 digits)", { exact: true }).fill("9876543210");
    await page.getByLabel("Candidate name").fill("Casey Candidate");
    await page.getByLabel("Candidate email").fill("casey@example.com");
    await page.getByLabel("Candidate phone (10 digits)").fill("9123456780");
    await page.getByLabel(/^Resume/).setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: pdf });
    await page.getByRole("button", { name: "Submit referral" }).click();
    await expect(page.getByText(/Referral submitted/)).toBeVisible();
    expect(mockCalls()).toContain("APPS POST https://apps.test/exec HAS_SECRET");
  });
});

test.describe("apply", () => {
  test("a share link preselects the role and the application is sent with the CV", async ({ page }) => {
    await page.goto("/apply?job=DM102");
    await expect(page.getByRole("dialog", { name: /Oracle/ })).toBeVisible();
    await page.getByRole("button", { name: "Apply for this role" }).click();
    await expect(page.getByLabel("Full name")).toBeFocused();
    await expect(page.getByText("ID DM102").first()).toBeVisible();
    await page.getByLabel("Full name").fill("Avery Applicant");
    await page.getByLabel("Email", { exact: true }).fill("avery@example.com");
    await page.getByLabel(/^CV/).setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: pdf });
    await page.getByRole("button", { name: "Submit application" }).click();
    await expect(page.getByText(/Tick the box to agree/)).toBeVisible();
    await page.getByRole("checkbox", { name: /I agree/ }).check();
    await page.getByRole("button", { name: "Submit application" }).click();
    await expect(page.getByText(/has reached our recruitment team/)).toBeVisible();
    expect(mockCalls()).toMatch(/Application: Oracle[^\n]*\(DM102\) from Avery Applicant/);
  });

  test("without a role the CV is sent for future roles", async ({ page }) => {
    await page.goto("/apply");
    await page.getByLabel("Full name").fill("Fran Future");
    await page.getByLabel("Email", { exact: true }).fill("fran@example.com");
    await page.getByLabel(/^CV/).setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: pdf });
    await page.getByRole("checkbox", { name: /I agree/ }).check();
    await page.getByRole("button", { name: "Send my CV" }).click();
    await expect(page.getByText(/Your CV has reached our recruitment team/)).toBeVisible();
    expect(mockCalls()).toContain("CV for future roles from Fran Future");
  });

  test("roles can be searched, fields show their own errors, and the policy opens in place", async ({ page }) => {
    await page.goto("/apply");
    const role = page.getByRole("combobox", { name: "Role" });
    await role.click();
    await role.fill("DM102");
    await expect(page.getByRole("listbox", { name: "Open roles" }).getByRole("option")).toHaveCount(2); // "No specific role" + the match
    await page.keyboard.press("Enter");
    await expect(role).toHaveValue(/ID DM102/);
    await expect(page.getByRole("button", { name: "Submit application" })).toBeVisible();

    await page.getByLabel("Full name").fill("A1");
    await page.getByLabel("Email", { exact: true }).fill("a@b");
    await page.getByRole("button", { name: "Submit application" }).click();
    await expect(page.getByText("Use letters, spaces, dots, hyphens or apostrophes only.")).toBeVisible();
    await expect(page.getByText(/Enter a valid email address/)).toBeVisible();
    await expect(page.locator("#apply-cv-error")).toHaveText("Attach your CV.");
    await expect(page.getByLabel("Full name")).toBeFocused();
    await page.getByLabel("Full name").fill("Asha Rao");
    await expect(page.getByText("Use letters, spaces, dots, hyphens or apostrophes only.")).toBeHidden();

    await page.getByRole("button", { name: "Privacy Policy" }).click();
    await expect(page.getByRole("dialog", { name: "Privacy & Cookie Policy" })).toBeVisible();
    await expect(page).toHaveURL(/\/apply$/);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Privacy & Cookie Policy" })).toBeHidden();
    await expect(page.getByRole("checkbox", { name: /I agree/ })).not.toBeChecked();
  });

  test("the API rejects closed roles, fake CVs and cross-site posts", async ({ request, baseURL }) => {
    const base = { kind: "apply", name: "Test", email: "t@example.com", consent: "yes" };
    const cv = { name: "cv.pdf", mimeType: "application/pdf", buffer: pdf };
    const post = (multipart: Record<string, string | typeof cv>, origin = baseURL!) => request.post("/api/candidate", { multipart, headers: { origin } });
    expect((await post({ ...base, job: "DM090", cv })).status()).toBe(410);
    expect((await post({ ...base, job: "DM101", cv: { ...cv, buffer: Buffer.from("not a pdf") } })).status()).toBe(422);
    expect((await post({ ...base, job: "DM101", cv }, "https://evil.example")).status()).toBe(403);
    expect((await post({ ...base, job: "DM101", cv, phone: "123" })).status()).toBe(422);
  });
});

test("contact form sends a general enquiry", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel("Name", { exact: true }).fill("Gale General");
  await page.getByLabel("Work email").fill("gale@example.com");
  await page.getByLabel("What do you need?").fill("A question about Digital Solutions.");
  await page.getByRole("button", { name: "Send enquiry" }).click();
  await expect(page.getByText("Message received")).toBeVisible();
  expect(mockCalls()).toContain("Staffing enquiry from Gale General");
});

test("axe: no serious or critical accessibility violations", async ({ page }) => {
  test.setTimeout(240_000);
  const failures: string[] = [];
  for (const r of [...PAGES, "/nope"]) {
    await page.goto(r);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    for (const v of violations.filter((x) => x.impact === "serious" || x.impact === "critical")) {
      failures.push(`${r}: ${v.id} (${v.impact}) x${v.nodes.length}: ${v.nodes[0]?.target.join(" ")}`);
    }
  }
  expect(failures, failures.join("\n")).toEqual([]);
});
