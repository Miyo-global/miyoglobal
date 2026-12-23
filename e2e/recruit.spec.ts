import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { confirm, enterCode, joinDesk, person } from "./support/recruit";

const CV = { name: "cv.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\nAsha Rao\n%%EOF\n") };
const TEXT = "Build and run payment services for an enterprise client, working with product and security teams.";
const WIDTHS = [375, 390, 768, 1024, 1440, 1920];
const SHOTS = process.env.E2E_SHOTS;

test.describe.serial("recruitment", () => {
  const problems: string[] = [];
  let root: Page, admin: Page, manager: Page, manager2: Page, asha: Page, ravi: Page, acme: Page, globex: Page;
  let jobUrl = "", jobRef = "", applicationUrl = "", cvUrl = "", briefUrl = "";

  test.beforeAll(async ({ browser, baseURL }) => {
    [root, admin, manager, manager2, asha, ravi, acme, globex] = await Promise.all(Array.from({ length: 8 }, () => person(browser, problems, baseURL!)));
  });

  test("guests can browse but every private page and endpoint is closed", async ({ page, request, baseURL }) => {
    for (const p of ["/candidate/dashboard", "/company/dashboard", "/miyodesk/dashboard", "/miyodesk/audit-logs"]) {
      await page.goto(p);
      await expect(page, p).toHaveURL(/\/login\//);
    }
    expect((await request.get("/api/recruit/files/x")).status()).toBe(401);
    expect((await request.get("/api/recruit/export")).status()).toBe(401);
    expect((await request.post("/api/candidate", { multipart: { consent: "yes" }, headers: { origin: baseURL! } })).status()).toBe(401);
    expect((await request.post("/api/candidate", { multipart: { consent: "yes" }, headers: { origin: "https://evil.example" } })).status()).toBe(403);
    expect((await request.get("/login")).headers()["x-robots-tag"]).toContain("noindex");
  });

  test("the homepage leads to Apply and Login without leaving the site", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    const hrefs = await page.locator("a[href]").evaluateAll((els) => els.map((e) => e.getAttribute("href")!));
    expect(hrefs.filter((h) => h.includes("miyoglobal.com") && !h.startsWith("mailto:"))).toEqual([]);
    expect(hrefs).toContain("/login");
    expect(hrefs).toContain("/apply");
  });

  test("a guest picks a job, signs in, comes back to it and applies", async () => {
    await asha.goto("/apply");
    await asha.getByRole("searchbox", { name: "Search open positions" }).fill("DM102");
    await expect(asha.getByText("1 of 4 positions match.")).toBeVisible();
    await asha.getByRole("list", { name: "Open positions" }).getByText("Oracle Fusion Finance Consultant").first().click();
    await asha.getByRole("button", { name: "Apply for this role" }).click();
    await expect(asha.getByLabel("Full name")).toBeFocused();
    await asha.getByLabel("Full name").fill("Asha Rao");
    await asha.getByLabel(/Current city/).fill("Pune");
    await asha.getByRole("button", { name: "Continue with email" }).click();
    await asha.waitForURL(/\/login\/candidate\?next=/);
    await enterCode(asha, "asha@people.test");
    await asha.waitForURL(/\/apply\?job=DM102/);
    await expect(asha.getByLabel("Full name")).toHaveValue("Asha Rao");
    await expect(asha.getByLabel(/Current city/)).toHaveValue("Pune");
    await expect(asha.getByLabel("Email", { exact: true })).toHaveValue("asha@people.test");
    await expect(asha.getByLabel("Role", { exact: true })).toHaveValue(/DM102/);
    await asha.getByRole("button", { name: "Submit application" }).click();
    await expect(asha.getByText("Attach your CV.", { exact: true })).toBeVisible();
    await asha.getByLabel(/^CV/).setInputFiles({ ...CV, buffer: Buffer.from("not a pdf") });
    await asha.getByRole("checkbox", { name: /I agree/ }).check();
    await asha.getByRole("button", { name: "Submit application" }).click();
    await expect(asha.getByText(/real PDF or DOCX/)).toBeVisible();
    await asha.getByLabel(/^CV/).setInputFiles(CV);
    await asha.getByRole("button", { name: "Submit application" }).click();
    await expect(asha.getByTestId("application-ref")).toHaveText(/^APP-/);
    await asha.getByRole("link", { name: "Follow this application" }).click();
    await expect(asha.getByRole("heading", { name: "Oracle Fusion Finance Consultant" })).toBeVisible();
    applicationUrl = asha.url();
    cvUrl = (await asha.getByRole("link", { name: "cv.pdf" }).getAttribute("href"))!;
    const file = await asha.request.get(cvUrl);
    expect(file.headers()["content-disposition"]).toContain("attachment");
    expect(await file.body()).toEqual(CV.buffer);
  });

  test("another candidate cannot open it, or the file, and tabs give no extra access", async () => {
    await ravi.goto("/login/company");
    await ravi.getByRole("link", { name: "Candidates" }).click();
    await ravi.waitForURL(/login\/candidate/);
    await enterCode(ravi, "ravi@people.test");
    await ravi.waitForURL(/candidate\/dashboard/);
    expect((await ravi.request.get(cvUrl)).status()).toBe(404);
    expect((await ravi.request.get("/api/recruit/export")).status()).toBe(403);
    await ravi.goto(new URL(applicationUrl).pathname);
    await expect(ravi.getByRole("heading", { name: "Oracle Fusion Finance Consultant" })).toHaveCount(0);
    await ravi.goto("/miyodesk/audit-logs");
    await expect(ravi).toHaveURL(/candidate\/dashboard/);
  });

  test("the Superadmin sets up an authenticator and invites the team", async () => {
    await joinDesk(root, "root@miyo.test");
    await root.goto("/miyodesk/team");
    for (const [name, email, role] of [["Anita Admin", "anita@miyo.test", "Admin"], ["Manoj Manager", "manoj@miyo.test", "Manager"], ["Meera Manager", "meera@miyo.test", "Manager"]]) {
      await root.getByLabel("Name", { exact: true }).fill(name);
      await root.getByLabel("Work email").fill(email);
      await root.getByLabel("Role").selectOption({ label: role });
      await root.getByRole("button", { name: "Send invitation" }).click();
      await expect(root.getByRole("cell", { name: email })).toBeVisible();
      await expect(root.getByLabel("Name", { exact: true })).toHaveValue("");
    }
    await Promise.all([joinDesk(admin, "anita@miyo.test"), joinDesk(manager, "manoj@miyo.test"), joinDesk(manager2, "meera@miyo.test")]);
    for (const p of [admin, manager]) {
      await expect(p.getByRole("link", { name: "Team" })).toHaveCount(0);
      expect((await p.goto("/miyodesk/team"))?.status()).toBe(404);
    }
    expect((await manager.goto("/miyodesk/audit-logs"))?.status()).toBe(404);
  });

  test("a manager's draft is approved, published and shows on Apply at once", async ({ page }) => {
    await manager.goto("/miyodesk/jobs/new");
    await manager.getByLabel("Job title").fill("Payments Engineer");
    await manager.getByLabel("Location").fill("Hyderabad");
    await manager.getByLabel("Job description").fill(TEXT);
    await manager.getByLabel(/Internal notes/).fill("margin 20 percent");
    await manager.getByRole("button", { name: "Save draft" }).click();
    await manager.waitForURL(/\/miyodesk\/jobs\/[0-9a-f-]{36}$/);
    jobUrl = new URL(manager.url()).pathname;
    await expect(manager.getByRole("button", { name: "Publish" })).toHaveCount(0);
    await confirm(manager, "Submit for approval");
    await expect(manager.getByText("Pending approval").first()).toBeVisible();
    expect((await manager2.goto(jobUrl))?.status()).toBe(404);
    await page.goto("/apply");
    await expect(page.getByText("Payments Engineer")).toHaveCount(0);
    await admin.goto(jobUrl);
    await confirm(admin, "Approve and publish");
    await expect(admin.getByText("Published", { exact: true }).first()).toBeVisible();
    jobRef = /MG\d+/.exec((await admin.locator("header").allTextContents()).join(" "))![0];
    await page.goto(`/apply?job=${jobRef}`);
    await expect(page.getByRole("dialog", { name: "Payments Engineer" })).toBeVisible();
    expect(await page.content()).not.toContain("margin 20 percent");
  });

  test("a manager's change waits for approval, and the audit shows who, before and after", async ({ request }) => {
    await manager.goto(`${jobUrl}/edit`);
    await admin.goto(`${jobUrl}/edit`);
    await manager.getByLabel("Job description").fill(`${TEXT} Includes on-call duty.`);
    await manager.getByRole("button", { name: "Send change for approval" }).click();
    await expect(manager.getByText("The public version has not changed.")).toBeVisible();
    expect(await (await request.get(`/apply?job=${jobRef}`)).text()).not.toContain("on-call");
    await admin.goto(jobUrl);
    await expect(admin.getByText("Change waiting for approval")).toBeVisible();
    await confirm(admin, "Approve change");
    await expect(admin.getByText("Change waiting for approval")).toHaveCount(0);
    expect(await (await request.get(`/apply?job=${jobRef}`)).text()).toContain("on-call");
    await admin.goto(`/miyodesk/audit-logs?action=job.revision_submit&q=${jobRef}`);
    await admin.locator("summary").first().click();
    await expect(admin.getByText("manoj@miyo.test").first()).toBeVisible();
    await expect(admin.getByText("Before", { exact: true }).first()).toBeVisible();
    await expect(admin.getByText(/Includes on-call duty/).first()).toBeVisible();
  });

  test("two people editing at once: the second is told, and keeps their text", async () => {
    await root.goto(`${jobUrl}/edit`);
    await admin.goto(`${jobUrl}/edit`);
    await admin.getByLabel("Department").fill("Payments");
    await admin.getByRole("button", { name: "Save", exact: true }).click();
    await admin.waitForURL(/saved=1/);
    await root.getByLabel("Department").fill("Cards");
    await root.getByRole("button", { name: "Save", exact: true }).click();
    await expect(root.getByText(/Someone else changed this job/)).toBeVisible();
    await expect(root.getByLabel("Department")).toHaveValue("Cards");
  });

  test("a company registers, is verified, sends a brief and reviews a consented shortlist", async () => {
    await Promise.all([["owner@acme.test", acme, "Acme"], ["owner@globex.test", globex, "Globex"]].map(async ([email, p, name]) => {
      const page = p as Page;
      await page.goto("/login/company");
      await enterCode(page, email as string);
      await page.waitForURL(/company\/onboarding/);
      await page.getByLabel("Registered name").fill(`${name} Private Limited`);
      await page.getByLabel("Name people know").fill(name as string);
      await page.getByRole("button", { name: "Create company" }).click();
      await page.waitForURL(/company\/verification/);
    }));
    await acme.getByLabel("Registration number").fill("27AAAAA0000A1Z5");
    await acme.getByLabel("Proof of registration").setInputFiles(CV);
    await acme.getByRole("button", { name: "Send for review" }).click();
    await expect(acme.getByText(/with a reviewer/)).toBeVisible();
    await admin.goto("/miyodesk/companies?status=PENDING");
    await admin.getByRole("link", { name: "Acme" }).click();
    await confirm(admin, "Approve");
    await acme.goto("/company/requirements/new");
    await acme.getByLabel("Role title").fill("Data Platform Lead");
    await acme.getByLabel("Location").fill("Pune");
    await acme.getByLabel("What will this person do?").fill(TEXT);
    await acme.getByRole("button", { name: "Save draft" }).click();
    await acme.waitForURL(/requirements\/[0-9a-f-]{36}$/);
    briefUrl = new URL(acme.url()).pathname;
    await confirm(acme, "Send to MIYO Desk");
    await expect(acme.getByText("MIYO Desk has your brief")).toBeVisible();
    expect((await globex.goto(briefUrl))?.status()).toBe(404);

    const desk = briefUrl.replace("/company/", "/miyodesk/");
    expect((await manager.goto(desk))?.status()).toBe(404);
    await admin.goto(desk);
    await confirm(admin, "Accept");
    await admin.getByRole("link", { name: "Create a job" }).click();
    await admin.waitForURL(/jobs\/new/);
    await admin.getByRole("button", { name: "Save draft" }).click();
    await admin.waitForURL(/\/miyodesk\/jobs\/[0-9a-f-]{36}$/);
    await confirm(admin, "Publish");
    await expect(admin.getByText("Published", { exact: true }).first()).toBeVisible();
    const ref = /MG\d+/.exec((await admin.locator("header").allTextContents()).join(" "))![0];

    await asha.goto(`/apply?job=${ref}`);
    await asha.getByRole("button", { name: "Apply for this role" }).click();
    await asha.getByRole("checkbox", { name: /I agree/ }).check();
    await asha.getByRole("checkbox", { name: /If I am shortlisted/ }).check();
    await asha.getByRole("button", { name: "Submit application" }).click();
    await expect(asha.getByTestId("application-ref")).toBeVisible();

    await admin.goto("/miyodesk/applications?q=Data+Platform");
    await admin.getByRole("link", { name: "Asha Rao" }).click();
    await admin.waitForURL(/applications\/[0-9a-f-]{36}/);
    await admin.getByLabel(/^Status/).selectOption({ label: "Shortlisted" });
    await admin.getByLabel(/Internal note/).fill("private remark");
    await admin.getByRole("button", { name: "Save", exact: true }).click();
    await expect(admin.locator("header").getByText("Shortlisted")).toBeVisible();
    await admin.getByRole("button", { name: "Share candidate" }).click();
    await expect(admin.getByRole("button", { name: "Stop sharing" })).toBeVisible();

    await acme.goto(briefUrl);
    await expect(acme.getByRole("heading", { name: "Asha Rao" })).toBeVisible();
    expect(await acme.content()).not.toMatch(/private remark|asha@people\.test/);
    const cv = (await acme.getByRole("link", { name: "Download CV" }).getAttribute("href"))!;
    expect((await acme.request.get(cv)).status()).toBe(200);
    expect((await globex.request.get(cv)).status()).toBe(404);
    expect((await acme.request.get(cvUrl)).status()).toBe((cv === cvUrl) ? 200 : 404);
    await acme.getByLabel("Comment").fill("Free on Tuesday");
    await acme.getByRole("button", { name: "Send feedback" }).click();
    await expect(acme.getByText("Free on Tuesday")).toBeVisible();
    await asha.goto("/candidate/applications");
    await asha.getByRole("link", { name: "Data Platform Lead" }).click();
    await expect(asha.getByText("Shortlisted").first()).toBeVisible();
    expect(await asha.content()).not.toContain("private remark");
  });

  test("closing a job removes it from Apply", async ({ request }) => {
    await admin.goto(jobUrl);
    await confirm(admin, "Close");
    await expect(admin.getByText("Closed", { exact: true }).first()).toBeVisible();
    expect(await (await request.get("/apply")).text()).not.toContain("Payments Engineer");
  });

  test("every page fits every width, passes axe and logs no errors", async () => {
    test.setTimeout(240_000);
    const app = new URL(applicationUrl).pathname;
    const desk = briefUrl.replace("/company/", "/miyodesk/");
    const work: [string, Page, string[]][] = [
      ["candidate", asha, ["/candidate/dashboard", "/candidate/profile", "/candidate/applications", app, "/candidate/settings", "/candidate/notifications", "/apply"]],
      ["company", acme, ["/company/dashboard", "/company/profile", "/company/verification", "/company/requirements", briefUrl, "/company/requirements/new", "/company/jobs", "/company/settings"]],
      ["admin", admin, ["/miyodesk/dashboard", "/miyodesk/jobs", jobUrl, `${jobUrl}/edit`, "/miyodesk/applications", "/miyodesk/candidates", "/miyodesk/companies", desk, "/miyodesk/audit-logs"]],
      ["root", root, ["/miyodesk/team", "/miyodesk/settings", "/miyodesk/notifications"]],
    ];
    const bad: string[] = [];
    await Promise.all(work.map(async ([who, page, paths]) => {
      for (const p of paths) {
        await page.goto(p);
        for (const width of WIDTHS) {
          await page.setViewportSize({ width, height: 900 });
          const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
          if (over > 0) bad.push(`${p} at ${width}: ${over}px too wide`);
          if (SHOTS && (width === 375 || width === 1440)) await page.screenshot({ path: `${SHOTS}/${who}${p.replace(/[0-9a-f-]{36}/, "id").replace(/\W+/g, "_")}-${width}.png`, fullPage: true });
        }
        const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
        for (const v of violations.filter((x) => x.impact === "serious" || x.impact === "critical")) bad.push(`${p}: ${v.id}: ${v.nodes[0]?.html.slice(0, 160)}`);
      }
    }));
    expect(bad, bad.join("\n")).toEqual([]);
    // 404 and 422 answers the tests above ask for on purpose are logged by the browser too.
    const real = problems.filter((x) => !/status of (404|422)/.test(x));
    expect(real, real.join("\n")).toEqual([]);
  });

  test("suspending someone ends their session at once, and logout works", async () => {
    await root.goto("/miyodesk/team");
    const row = root.getByRole("row", { name: /meera@miyo\.test/ });
    await row.getByRole("button", { name: "Suspend" }).click();
    await root.getByRole("dialog").getByRole("button", { name: "Suspend" }).click();
    await expect(row.getByText("Suspended")).toBeVisible();
    await manager2.goto("/miyodesk/dashboard");
    await expect(manager2).toHaveURL(/login\/miyodesk/);
    await ravi.setViewportSize({ width: 1440, height: 900 });
    await ravi.goto("/candidate/settings");
    await ravi.getByRole("button", { name: "Log out everywhere" }).click();
    await ravi.waitForURL(/\/login/);
    await ravi.goto("/candidate/dashboard");
    await expect(ravi).toHaveURL(/\/login\/candidate/);
  });
});
