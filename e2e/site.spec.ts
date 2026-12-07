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
const origin = { Origin: "http://localhost:3111" };
const pdf = Buffer.from("%PDF-1.4\n%mock cv\n");

async function slugFor(request: import("@playwright/test").APIRequestContext, ref: string) {
  const html = await (await request.get("/jobs")).text();
  const slug = html.match(new RegExp(`href="/jobs/([a-z0-9-]+-${ref.toLowerCase()})"`))?.[1];
  expect(slug, ref).toBeTruthy();
  return slug!;
}

test.describe("jobs board", () => {
  test("lists live roles, never leaks hiring-manager emails", async ({ page, request }) => {
    await page.goto("/jobs");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    for (const t of ["Senior Workday Integration Consultant", "Oracle Fusion Finance Consultant", "Data Engineer", "Medical Coder"]) {
      await expect(page.getByRole("link", { name: new RegExp(t) }).first()).toBeVisible();
    }
    await expect(page.getByText("Closed Role")).toHaveCount(0);
    for (const p of ["/jobs", "/api/jobs", "/jobs-sitemap.xml"]) expect(await (await request.get(p)).text(), p).not.toContain("hm-private");
  });

  test("filters narrow the list and keep state in the URL", async ({ page }) => {
    await page.goto("/jobs?location=hyderabad");
    await expect(page.getByText("Medical Coder")).toHaveCount(0);
    await expect(page.getByRole("link", { name: /Data Engineer/ }).first()).toBeVisible();
    await page.goto("/jobs?q=workday");
    await expect(page.getByRole("link", { name: /Workday/ }).first()).toBeVisible();
    await expect(page.getByText("Oracle Fusion Finance Consultant")).toHaveCount(0);
    // Filtered views are noindex; the unfiltered board is indexable.
    expect(await page.locator('meta[name="robots"]').first().getAttribute("content")).toContain("noindex");
  });

  test("job detail renders, closed roles get 410 and unknown slugs 404", async ({ request }) => {
    const slug = await slugFor(request, "DM103");
    const res = await request.get(`/jobs/${slug}`);
    expect(res.status()).toBe(200);
    const html = await res.text();
    expect(html).toContain("Data Engineer");
    expect(html).toContain('"@type":"JobPosting"'); // DM103 is the only role with a posted date
    const undated = await (await request.get(`/jobs/${await slugFor(request, "DM101")}`)).text();
    expect(undated).not.toContain('"@type":"JobPosting"');
    expect((await request.get("/jobs/closed-role-dm090")).status()).toBe(410);
    expect((await request.get("/jobs/not-a-real-role")).status()).toBe(404);
  });

  test("hubs and the jobs sitemap follow the three-real-roles rule", async ({ request }) => {
    const map = await (await request.get("/jobs-sitemap.xml")).text();
    expect(map).toContain("/jobs/location/hyderabad"); // three Hyderabad roles
    expect(map).not.toContain("/jobs/location/bengaluru"); // one role
    expect(map).not.toContain("sample-");
    const thin = await (await request.get("/jobs/location/bengaluru")).text();
    expect(thin).toMatch(/<meta name="robots" content="noindex/);
  });
});

test.describe("forms", () => {
  test("apply form checks the CV in the browser and submits", async ({ page, request }) => {
    await page.goto(`/jobs/${await slugFor(request, "DM101")}`);
    const form = page.locator("form", { has: page.getByRole("button", { name: "Send application" }) });
    await form.getByLabel("Full name").fill("Casey Candidate");
    await form.getByLabel("Email").fill("casey@example.com");
    const file = form.locator('input[type="file"]');
    await file.setInputFiles({ name: "cv.txt", mimeType: "text/plain", buffer: Buffer.from("hello") });
    await expect(form.getByText("Please choose a PDF or DOCX file.")).toBeVisible();
    await file.setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: pdf });
    const consent = form.getByRole("checkbox");
    if (await consent.count()) await consent.first().check();
    await form.getByRole("button", { name: "Send application" }).click();
    await expect(page.getByRole("status").filter({ hasText: /received|thank/i }).first()).toBeVisible();
    expect(mockCalls()).toContain("Application: Senior Workday Integration Consultant (DM101) from Casey Candidate");
  });

  test("candidate API validates origin, CV bytes and open roles", async ({ request }) => {
    const base = { kind: "apply", name: "Casey", email: "casey@example.com", consent: "yes", website: "", job: await slugFor(request, "DM102") };
    const cv = (name: string, buffer: Buffer, mimeType = "application/pdf") => ({ cv: { name, mimeType, buffer } });
    expect((await request.post("/api/candidate", { multipart: { ...base, ...cv("cv.pdf", pdf) } })).status()).toBe(403);
    // A .pdf name with non-PDF bytes is refused on the server.
    expect((await request.post("/api/candidate", { headers: origin, multipart: { ...base, ...cv("cv.pdf", Buffer.from("not a pdf")) } })).status()).toBe(422);
    expect((await request.post("/api/candidate", { headers: origin, multipart: base })).status()).toBe(422);
    expect((await request.post("/api/candidate", { headers: origin, multipart: { ...base, job: "closed-role-dm090", ...cv("cv.pdf", pdf) } })).status()).toBe(410);
    const reg = await request.post("/api/candidate", { headers: origin, multipart: { kind: "register", name: "Riley", email: "riley@example.com", consent: "yes", website: "", sector: "Technology" } });
    expect(reg.status()).toBe(200);
  });
});

test("v2 routes answer 200 and redirects are permanent", async ({ request }) => {
  const routes = ["/employers", "/employers/permanent-hiring", "/employers/rpo", "/employers/request-talent", "/candidates", "/candidates/register", "/candidates/resources", "/industries", "/industries/technology", "/locations", "/locations/hyderabad", "/insights", "/insights/salary-guide", "/careers"];
  for (const p of routes) expect((await request.get(p)).status(), p).toBe(200);
  for (const [from, to] of [["/staffing-solutions", "/employers"], ["/staffing-solutions.html", "/employers"], ["/contact.html", "/contact"]]) {
    const res = await request.get(from, { maxRedirects: 0 });
    expect(res.status(), from).toBe(308);
    expect(res.headers().location, from).toMatch(new RegExp(`${to}$`));
  }
  const salary = await (await request.get("/insights/salary-guide")).text();
  expect(salary).toMatch(/<meta name="robots" content="noindex/);
  expect(salary).toContain("Illustrative sample data, not MIYO market data.");
});

const AXE_ROUTES = ["/", "/employers", "/employers/executive-search", "/employers/request-talent", "/digital-solutions", "/candidates", "/candidates/register", "/candidates/resources", "/jobs", "/jobs/location/hyderabad", "/industries", "/industries/technology", "/locations", "/locations/ras-al-khaimah", "/insights", "/insights/salary-guide", "/case-studies", "/about", "/careers", "/contact", "/privacy-policy", "/terms", "/blog", "/nope"];

test("axe: no serious or critical accessibility violations", async ({ page, request }) => {
  test.setTimeout(240_000);
  const routes = [...AXE_ROUTES, `/jobs/${await slugFor(request, "DM101")}`];
  const failures: string[] = [];
  for (const r of routes) {
    await page.goto(r);
    const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    for (const v of violations.filter((x) => x.impact === "serious" || x.impact === "critical")) {
      failures.push(`${r}: ${v.id} (${v.impact}) x${v.nodes.length}: ${v.nodes[0]?.target.join(" ")}`);
    }
  }
  expect(failures, failures.join("\n")).toEqual([]);
});
