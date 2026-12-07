import { expect, test, type Page } from "@playwright/test";
import { randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import pg from "pg";
import sharp from "sharp";

const ADMIN = "http://adm.localhost:3111";
const EMAIL = process.env.SEED_ADMIN_EMAIL ?? "admin@miyoglobal.test";
const PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? "";
const CRON = { Authorization: "Bearer e2e-cron-secret" };
const mockCalls = () => readFileSync("/tmp/miyo-e2e-mock-calls.log", "utf8");
const ALT = "A recruiter reviewing candidate resumes at a bright modern office desk";

let page: Page;
let slug = "gcc-staffing-guide-2026";

const confirmDialog = (name = "Delete") => page.getByRole("dialog").getByRole("button", { name }).click();
/** Publish, Update and Schedule all ask first; confirm with the same label. */
const publish = async (name: "Publish" | "Update" | "Schedule") => {
  await page.getByRole("button", { name, exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("/blog/");
  await confirmDialog(name);
};
/** Click Link, answer the in-app link dialog with `value` and return the URL it was prefilled with. */
const editLink = async (value: string) => {
  await page.getByRole("button", { name: "Link", exact: true }).click();
  const box = page.getByRole("dialog").getByRole("textbox");
  await expect(box).toBeFocused();
  const shown = await box.inputValue();
  await box.fill(value);
  await page.getByRole("dialog").getByRole("button", { name: "Apply" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
  return shown;
};

async function login(page: Page) {
  await page.goto(`${ADMIN}/login`);
  await page.getByLabel("Email").fill(EMAIL);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe.serial("studio to public flow", () => {
  test.beforeAll(async ({ browser }) => {
    page = await browser.newPage({ baseURL: "http://localhost:3111" });
  });

  test("host lock", async ({ request }) => {
    expect((await request.get("/studio/login")).status()).toBe(404);
    expect((await request.get("/api/auth/get-session")).status()).toBe(404);
    expect((await request.get("/login")).status()).toBe(404);
    expect((await request.get(`${ADMIN}/about`)).status()).toBe(404);
    const root = await request.get(`${ADMIN}/`, { maxRedirects: 0 });
    expect(root.headers()["location"]).toBe("/login");
    const robots = await request.get(`${ADMIN}/robots.txt`);
    expect(await robots.text()).toContain("Disallow: /");
    const res = await page.goto(`${ADMIN}/login`);
    expect(res?.headers()["x-robots-tag"]).toContain("noindex");
    expect(res?.headers()["cache-control"]).toContain("no-store");
  });

  test("login with email and password, no 2FA", async () => {
    await page.goto(`${ADMIN}/posts`);
    await expect(page).toHaveURL(/\/login$/);
    await page.getByLabel("Email").fill(EMAIL);
    await page.getByLabel("Password").fill("wrong-password-123");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator('p.error[role="alert"]')).toContainText("Invalid email or password");
    await login(page);
    await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
  });

  test("write and publish a post", async () => {
    await page.getByRole("link", { name: "Posts" }).click();
    await page.getByRole("button", { name: "New post" }).click();
    await expect(page).toHaveURL(/\/posts\/\d+$/);
    await expect(page.locator(".tiptap")).toBeVisible(); // client-only editor: page is hydrated, so fills stick

    await page.getByLabel("Title (H1)").fill("GCC staffing guide for 2026");
    await page.getByLabel("Quick answer / TL;DR").fill("A GCC staffing plan starts with scope, then hiring waves.");
    await page.locator(".tiptap").click();
    await page.keyboard.type("A GCC staffing programme needs a clear plan. ");
    await page.keyboard.press("Enter");
    await page.getByLabel("Heading", { exact: true }).selectOption("2");
    await page.keyboard.type("What is GCC staffing?");
    await page.keyboard.press("Enter");
    await page.keyboard.type("It is the hiring of teams for a global capability centre.");
    await page.keyboard.press("Enter");
    await page.getByLabel("Heading", { exact: true }).selectOption("4");
    await page.keyboard.type("Hiring waves");
    await expect(page.getByLabel("Heading", { exact: true })).toHaveValue("4");
    await page.keyboard.press("Enter");

    // MG-216: bold does not carry into the next paragraph after Enter.
    await page.getByRole("button", { name: "Bold (Ctrl+B)" }).click();
    await page.keyboard.type("Bold lead");
    await page.keyboard.press("Enter");
    await page.keyboard.type("plain follow-up");
    await expect(page.locator(".tiptap p", { hasText: "plain follow-up" }).locator("strong")).toHaveCount(0);
    await expect(page.locator(".tiptap strong")).toHaveText("Bold lead");
    // MG-213: underline (button and Ctrl/Cmd+U) and inline code.
    await page.keyboard.press("Enter");
    await page.keyboard.press("ControlOrMeta+u");
    await page.keyboard.type("underlined");
    await page.keyboard.press("ControlOrMeta+u");
    await page.keyboard.type(" then ");
    await page.getByRole("button", { name: "Inline code" }).click();
    await page.keyboard.type("npm ci");
    await page.getByRole("button", { name: "Inline code" }).click();
    await expect(page.locator(".tiptap u")).toHaveText("underlined");
    await expect(page.locator(".tiptap code")).toHaveText("npm ci");
    // MG-211: Link inserts, prefills the current href, updates, and removes on empty.
    await page.keyboard.type(" ");
    expect(await editLink("https://example.com/a")).toBe("");
    const a = page.locator('.tiptap a[href="https://example.com/a"]');
    await expect(a).toHaveText("https://example.com/a");
    await a.click();
    expect(await editLink("https://example.com/b")).toBe("https://example.com/a");
    await expect(page.locator('.tiptap a[href="https://example.com/b"]')).toHaveText("https://example.com/a");
    await page.locator(".tiptap a").click();
    expect(await editLink("")).toBe("https://example.com/b");
    await expect(page.locator(".tiptap a")).toHaveCount(0);
    await page.locator(".tiptap p", { hasText: "underlined" }).click();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");

    await page.getByRole("button", { name: "Table", exact: true }).click();
    await page.getByRole("button", { name: "Insert table" }).click();
    await expect(page.locator(".tiptap")).toBeFocused();
    await page.keyboard.type("Wave");
    await page.keyboard.press("Tab");
    await page.keyboard.type("Roles");
    await page.getByRole("button", { name: "+ Row below" }).click();
    await expect(page.locator(".tiptap tr")).toHaveCount(4);

    await page.getByLabel("Focus keyword").fill("GCC staffing");
    await page.getByLabel(/^Meta title/).fill("GCC staffing guide for 2026 | MIYO");
    await page.getByLabel(/^Meta description/).fill("x".repeat(150));
    await page.getByLabel("Category").selectOption({ label: "Staffing" });
    await page.getByLabel("Slug", { exact: true }).fill(slug);

    // MG-7: in-app navigation while dirty asks first; Cancel keeps the edits.
    await page.getByRole("link", { name: "Dashboard" }).click();
    await expect(page.getByRole("dialog")).toContainText("Leave without saving?");
    await confirmDialog("Cancel");
    await expect(page).toHaveURL(/\/posts\/\d+$/);
    await expect(page.getByLabel("Title (H1)")).toHaveValue("GCC staffing guide for 2026");
    await page.evaluate(() => history.back());
    await expect(page.getByRole("dialog")).toContainText("Leave without saving?");
    await confirmDialog("Cancel");
    await expect(page).toHaveURL(/\/posts\/\d+$/);
    await expect(page.getByLabel("Title (H1)")).toHaveValue("GCC staffing guide for 2026");

    // Publish asks for confirmation, showing the title and URL; Cancel does nothing.
    await page.getByRole("button", { name: "Publish", exact: true }).click();
    await expect(page.getByRole("dialog")).toContainText(`"GCC staffing guide for 2026" at http://localhost:3111/blog/${slug}`);
    await confirmDialog("Cancel");
    await expect(page.locator("h1 .pill")).toHaveText("draft");
    await publish("Publish");
    await expect(page.getByText("Saved as published")).toBeVisible();
    await expect(page.locator("h1 .pill")).toHaveText("published");
  });

  test("leaving a dirty editor: confirm leaves, clean editor leaves without asking", async () => {
    await page.getByRole("link", { name: "Posts" }).click();
    await expect(page).toHaveURL(/\/posts$/);
    await expect(page.getByRole("dialog")).toBeHidden();
    await page.getByRole("link", { name: "GCC staffing guide for 2026" }).click();
    await page.getByLabel("Quick answer / TL;DR").fill("Edited but not saved.");
    await page.getByRole("link", { name: "Dashboard" }).click();
    await confirmDialog("Leave");
    await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
    await page.goto(`${ADMIN}/posts`);
    await page.getByRole("link", { name: "GCC staffing guide for 2026" }).click();
    await expect(page.getByLabel("Quick answer / TL;DR")).toHaveValue("A GCC staffing plan starts with scope, then hiring waves.");
  });

  test("posts list sorts by column with state in the URL", async () => {
    await page.goto(`${ADMIN}/posts`);
    await page.getByRole("link", { name: "Title", exact: true }).click();
    await expect(page).toHaveURL(/sort=title&dir=asc/);
    await expect(page.getByRole("columnheader", { name: /Title/ })).toHaveAttribute("aria-sort", "ascending");
    await page.getByRole("link", { name: /^Title/ }).click();
    await expect(page).toHaveURL(/sort=title&dir=desc/);
    await page.getByRole("link", { name: "Published", exact: true }).click();
    await expect(page).toHaveURL(/sort=published&dir=desc/);
    await expect(page.getByRole("columnheader", { name: /Published/ })).toHaveAttribute("aria-sort", "descending");
  });

  test("cover upload enforces alt text and image rules", async () => {
    await page.getByRole("link", { name: "Media" }).click();
    await expect(page.getByText("The media library is empty.")).toBeVisible();
    await expect(page.getByText(/at least 1200px wide/).first()).toBeVisible();

    const png = await sharp({ create: { width: 1600, height: 900, channels: 3, background: "#336699" } }).png().toBuffer();
    const small = await sharp({ create: { width: 300, height: 200, channels: 3, background: "#996633" } }).png().toBuffer();
    const upload = async (buffer: Buffer, alt: string, name = "cover.png") => {
      await page.locator('input[type="file"]').setInputFiles({ name, mimeType: "image/png", buffer });
      await page.getByLabel(/^Alt text/).fill(alt);
      await page.getByRole("button", { name: "Upload" }).click();
    };

    await upload(png, "too short");
    await expect(page.locator('p.error[role="alert"]')).toContainText("8-20 words");
    await upload(small, ALT);
    await expect(page.locator('p.error[role="alert"]')).toContainText("at least 1200px");
    await page.locator('input[type="file"]').setInputFiles({ name: "x.png", mimeType: "image/png", buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'></svg>") });
    await page.getByLabel(/^Alt text/).fill(ALT);
    await page.getByRole("button", { name: "Upload" }).click();
    await expect(page.locator('p.error[role="alert"]')).toContainText("Only JPEG, PNG, WebP or AVIF");
    await upload(png, ALT);
    await expect(page.locator(".media-grid img").first()).toBeVisible();
  });

  test("attach cover and see the post publicly", async ({ request }) => {
    await page.getByRole("link", { name: "Posts" }).click();
    await page.getByRole("link", { name: "GCC staffing guide for 2026" }).click();
    await page.getByRole("button", { name: /Choose cover/ }).click();
    await page.getByRole("button", { name: "Use this image" }).first().click();
    // MG-210: Image opens the picker as a dialog and inserts the chosen image with its alt text.
    await page.locator(".tiptap p").last().click();
    await page.getByRole("button", { name: "Image", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Insert image" })).toBeVisible();
    await page.getByRole("dialog", { name: "Insert image" }).getByRole("button", { name: "Use this image" }).first().click();
    await expect(page.getByRole("dialog", { name: "Insert image" })).toBeHidden();
    await expect(page.locator(`.tiptap img[alt="${ALT}"]`)).toHaveCount(1);
    await publish("Update");
    await expect(page.getByText("Saved as published")).toBeVisible();

    await page.goto(`/blog/${slug}`);
    await expect(page.locator(`.b-body img[alt="${ALT}"]`)).toHaveCount(1);
    await expect(page.locator(".b-body u")).toHaveText("underlined");
    await expect(page.locator(".b-body code")).toHaveText("npm ci");
    await expect(page.locator(".b-body p", { hasText: "plain follow-up" }).locator("strong")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("GCC staffing guide for 2026");
    // The table of contents appears only from TOC_MIN headings (post-view.tsx); this short post has fewer.
    await expect(page.getByRole("navigation", { name: "In this article" })).toHaveCount(0);
    await expect(page.locator("#what-is-gcc-staffing")).toBeVisible();
    await expect(page.locator(".b-quick")).toContainText("Quick answer");
    await expect(page.locator(".b-body h4")).toHaveText("Hiring waves");
    await expect(page.locator(".b-table th").nth(1)).toHaveText("Roles");
    await expect(page.locator(".b-table tr")).toHaveCount(4);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", `http://localhost:3111/blog/${slug}`);
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article");
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
    const og = await page.locator('meta[property="og:image"]').getAttribute("content");
    expect(og).toBeTruthy();
    await expect(page.locator('meta[property="og:image:alt"]')).toHaveAttribute("content", ALT);
    const ogRes = await request.get(og as string);
    expect(ogRes.status()).toBe(200);
    expect(ogRes.headers()["content-type"]).toContain("image/webp");
    const meta = await sharp(await ogRes.body()).metadata();
    expect([meta.width, meta.height]).toEqual([1200, 630]);

    const ld = (await page.locator('script[type="application/ld+json"]').allInnerTexts()).map((t) => JSON.parse(t));
    expect(ld.map((x) => x["@type"])).toEqual(expect.arrayContaining(["BlogPosting", "BreadcrumbList"]));
    const article = ld.find((x) => x["@type"] === "BlogPosting");
    expect(article.headline).toBe("GCC staffing guide for 2026");
    expect(article.datePublished).toBeTruthy();
    expect(article.dateModified).toBeTruthy();

    await page.goto("/blog");
    await expect(page.getByRole("link", { name: "GCC staffing guide for 2026" }).first()).toBeVisible();
    // MG-217: one blog name everywhere.
    await expect(page).toHaveTitle("MIYO Journal | MIYO Global");
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute("content", "MIYO Journal | MIYO Global");
    const blogLd = (await page.locator('script[type="application/ld+json"]').allInnerTexts()).map((t) => JSON.parse(t));
    expect(JSON.stringify(blogLd)).toContain('"name":"MIYO Journal"');
    await page.goto("/blog/search?q=GCC");
    await expect(page.getByText("1 result for")).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("feeds, sitemaps, robots and llms.txt", async ({ request }) => {
    const index = await (await request.get("/sitemap.xml")).text();
    expect(index).toContain("pages-sitemap.xml");
    expect(index).toContain("posts-sitemap.xml");
    expect(index).toContain("jobs-sitemap.xml");
    const posts = await (await request.get("/posts-sitemap.xml")).text();
    expect(posts).toContain(`/blog/${slug}`);
    expect(posts).toContain("<lastmod>");
    const pages = await (await request.get("/pages-sitemap.xml")).text();
    expect(pages).toContain("/editorial-policy");
    expect(pages).toContain("/blog/category/staffing");
    const rss = await request.get("/feed.xml");
    expect(rss.headers()["content-type"]).toContain("rss");
    expect(await rss.text()).toContain(`/blog/${slug}`);
    expect(await (await request.get("/llms.txt")).text()).toContain("GCC staffing guide for 2026");
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /blog/search");
    // A blanket query-string rule would block /_next/image?url=... from image crawlers.
    expect(robots).not.toContain("/*?*");
    expect(robots).toContain("GPTBot");
    expect(robots).toContain("Sitemap: http://localhost:3111/sitemap.xml");
    expect(robots).not.toContain("posts-sitemap.xml");
    expect(robots).not.toContain("uploads");
    expect(await (await request.get("/indexnow-key.txt")).text()).toBe("e2ekey1234567890");
    expect(mockCalls()).toMatch(/INDEXNOW .*\/blog\/gcc-staffing-guide-2026/);
  });

  test("slug change 301s the old URL", async ({ request }) => {
    await page.goto(`${ADMIN}/posts`);
    await page.getByRole("link", { name: "GCC staffing guide for 2026" }).click();
    await page.getByLabel("Slug", { exact: true }).fill("search");
    await publish("Update");
    await expect(page.locator('p.error[role="alert"]')).toContainText("Slug must be");
    const next = "gcc-staffing-guide-updated";
    await page.getByLabel("Slug", { exact: true }).fill(next);
    await publish("Update");
    await expect(page.getByText("Saved as published")).toBeVisible();
    const old = await request.get(`/blog/${slug}`, { maxRedirects: 0 });
    expect(old.status()).toBe(301);
    expect(old.headers()["location"]).toContain(`/blog/${next}`);
    expect((await request.get(`/blog/${next}`)).status()).toBe(200);
    slug = next;
  });

  test("noindex hides a post from the sitemap", async ({ request }) => {
    await page.goto(`${ADMIN}/posts`);
    await page.getByRole("link", { name: "GCC staffing guide for 2026" }).click();
    await page.getByLabel(/noindex/).check();
    await publish("Update");
    await expect(page.getByText("Saved as published")).toBeVisible();
    expect(await (await request.get("/posts-sitemap.xml")).text()).not.toContain(`/blog/${slug}`);
    await page.goto(`/blog/${slug}`);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  });

  test("preview, schedule, cron, cancel, unpublish and delete", async ({ request }) => {
    const draftSlug = "scheduled-flow-post";
    await page.goto(`${ADMIN}/posts`);
    await page.getByRole("button", { name: "New post" }).click();
    await expect(page).toHaveURL(/\/posts\/\d+$/);
    await expect(page.locator(".tiptap")).toBeVisible(); // client-only editor: page is hydrated, so fills stick
    const id = page.url().split("/").pop();
    await expect(page.getByRole("button", { name: "Save", exact: true })).toBeDisabled();
    await page.getByLabel("Title (H1)").fill("Discard me");
    await expect(page.getByText("Unsaved changes")).toBeVisible();
    await page.getByRole("button", { name: "Discard changes" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Discard" }).click();
    await expect(page.getByLabel("Title (H1)")).toHaveValue("");
    await page.getByLabel("Title (H1)").fill("Scheduled flow post");
    await page.getByLabel("Slug", { exact: true }).fill(draftSlug);
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByText(/Saved as draft/)).toBeVisible();

    await page.goto(`${ADMIN}/preview/${id}`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Scheduled flow post");
    await expect(page.getByRole("status")).toContainText("draft");
    await expect(page.locator(".b-byline")).toContainText("Draft, not published");
    await expect(page.locator(".b-byline")).not.toContainText(/Published|min read/);
    // A generic admin account is credited to the organisation, never shown as a person (isGenericAuthor in post-view.tsx).
    await expect(page.locator(".b-byline a").first()).toHaveAttribute("href", "http://localhost:3111/about");
    await expect(page.locator(".b-byline a").first()).toHaveText("MIYO Global");
    await expect(page.locator(".crumbs").getByRole("link", { name: "Blog", exact: true })).toHaveAttribute("href", "http://localhost:3111/blog");
    await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
    const anon = await request.get(`${ADMIN}/preview/${id}`, { maxRedirects: 0, headers: { Cookie: "" } });
    expect(anon.status()).not.toBe(200);
    expect((await request.get(`/blog/${draftSlug}`)).status()).toBe(404);

    const schedule = async () => {
      await page.goto(`${ADMIN}/posts/${id}`);
      await page.getByLabel("Schedule for (IST)").fill("2099-01-15T10:30");
      await page.getByRole("button", { name: "Schedule", exact: true }).click();
      await expect(page.getByRole("dialog")).toContainText("2099-01-15 10:30 IST");
      await confirmDialog("Schedule");
      await expect(page.locator("h1 .pill")).toHaveText("scheduled");
    };
    await schedule();
    await page.reload();
    await expect(page.getByLabel("Schedule for (IST)")).toHaveValue("2099-01-15T10:30");

    await page.getByRole("button", { name: "Cancel schedule" }).click();
    await expect(page.locator("h1 .pill")).toHaveText("draft");
    await schedule();

    expect((await request.get("/api/cron/publish")).status()).toBe(401);
    expect((await request.get("/api/cron/publish", { headers: { Authorization: "Bearer wrong" } })).status()).toBe(401);
    expect(await (await request.get("/api/cron/publish", { headers: CRON })).json()).toEqual({ published: 0 });
    expect((await request.get(`/blog/${draftSlug}`)).status()).toBe(404);

    const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
    await pool.query("update posts set scheduled_at = timezone('utc', now()) - interval '1 minute' where id = $1", [id]);
    expect(await (await request.get("/api/cron/publish", { headers: CRON })).json()).toEqual({ published: 1 });
    const { rows } = await pool.query("select status, published_at from posts where id = $1", [id]);
    expect(rows[0].status).toBe("published");
    expect(rows[0].published_at).toBeTruthy();
    const audited = await pool.query("select 1 from audit_log where action = 'post.cron-publish' and target = $1", [id]);
    expect(audited.rowCount).toBe(1);
    await pool.end();
    expect((await request.get(`/blog/${draftSlug}`)).status()).toBe(200);
    expect(await (await request.get("/posts-sitemap.xml")).text()).toContain(draftSlug);
    expect(await (await request.get("/feed.xml")).text()).toContain(draftSlug);
    expect(await (await request.get("/llms.txt")).text()).toContain("Scheduled flow post");
    expect(mockCalls()).toContain(`/blog/${draftSlug}`);

    await page.goto(`${ADMIN}/posts/${id}`);
    await page.getByRole("button", { name: "Unpublish" }).click();
    await expect(page.locator("h1 .pill")).toHaveText("draft");
    expect((await request.get(`/blog/${draftSlug}`)).status()).toBe(404);
    expect(await (await request.get("/blog")).text()).not.toContain("Scheduled flow post");

    await page.getByRole("button", { name: "Delete post" }).click();
    await confirmDialog();
    await expect(page).toHaveURL(/\/posts$/);
    await expect(page.getByRole("link", { name: "Scheduled flow post" })).toHaveCount(0);
  });

  test("media in use is protected and deletes remove R2 objects", async () => {
    await page.goto(`${ADMIN}/media`);
    await expect(page.getByRole("button", { name: "Upload" })).toBeDisabled();
    await expect(page.getByText("Select a file to upload.")).toBeVisible();
    await page.getByRole("button", { name: "Delete" }).first().click();
    await confirmDialog();
    await expect(page.locator('p.error[role="alert"]')).toContainText("used by a post");
    const png = await sharp({ create: { width: 1300, height: 800, channels: 3, background: "#225588" } }).png().toBuffer();
    await page.locator('input[type="file"]').setInputFiles({ name: "x.png", mimeType: "image/png", buffer: png });
    await page.getByLabel(/^Alt text/).fill(ALT);
    await page.getByRole("button", { name: "Upload" }).click();
    await expect(page.locator(".media-grid figure")).toHaveCount(2);
    expect(mockCalls()).toMatch(/R2 PUT \/e2e-public\/[a-f0-9-]+-avif\.avif/);
    // MG-215: search by alt text or file name.
    await page.getByPlaceholder("Search by alt text or file name").fill("recruiter reviewing");
    await expect(page.locator(".media-grid figure")).toHaveCount(2);
    await page.getByPlaceholder("Search by alt text or file name").fill("no such picture");
    await expect(page.getByText(/No images match/)).toBeVisible();
    await page.getByPlaceholder("Search by alt text or file name").fill("");
    await page.getByRole("button", { name: "Delete" }).first().click();
    await confirmDialog();
    await expect(page.locator(".media-grid figure")).toHaveCount(1);
    expect(mockCalls().match(/R2 DELETE/g)).toHaveLength(3);
  });

  test("a 7MB noise PNG is compressed in the browser and stored on R2 with Content-Length", async () => {
    await page.goto(`${ADMIN}/media`);
    const noise = await sharp(randomBytes(1800 * 1300 * 3), { raw: { width: 1800, height: 1300, channels: 3 } }).png().toBuffer();
    expect(noise.length).toBeGreaterThan(6_500_000);
    await page.locator('input[type="file"]').setInputFiles({ name: "noise.png", mimeType: "image/png", buffer: noise });
    await page.getByLabel(/^Alt text/).fill(ALT);
    await page.getByRole("button", { name: "Upload" }).click();
    await expect(page.getByText("Image uploaded")).toBeVisible({ timeout: 60_000 });
    await expect(page.locator(".media-grid figure")).toHaveCount(2);
    expect(mockCalls()).not.toContain("R2 411");
  });

  test("headings change only the caret's block; toolbar stays pinned on long posts", async () => {
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto(`${ADMIN}/posts`);
    await page.getByRole("button", { name: "New post" }).click();
    await expect(page).toHaveURL(/\/posts\/\d+$/);
    const body = page.locator(".tiptap");
    await expect(body).toBeVisible();
    await body.click();
    for (let i = 1; i <= 25; i++) {
      await page.keyboard.type(`Para ${i}`);
      if (i < 25) await page.keyboard.press("Enter");
    }
    const blocks = body.locator(":scope > *");
    await expect(blocks).toHaveCount(25); // Enter makes real paragraphs, not <br> inside one
    const heading = page.getByLabel("Heading", { exact: true });
    const tags = () => blocks.evaluateAll((els) => els.map((e) => e.tagName.toLowerCase()));
    /** Put the DOM selection (anchor -> focus) inside paragraphs, wait for the editor to pick it up, then choose a level the way a user does (focus leaves the editor). */
    const select = async (a: [number, number], f: [number, number]) => {
      await body.focus();
      await body.evaluate((el, [a, f]) => {
        const text = (n: number) => el.children[n - 1].firstChild!;
        getSelection()!.setBaseAndExtent(text(a[0]), a[1], text(f[0]), f[1]);
      }, [a, f]);
      await page.waitForFunction(([a, f]) => {
        const s = getSelection()!;
        const el = document.querySelector(".tiptap")!;
        return s.anchorNode === el.children[a[0] - 1].firstChild && s.focusNode === el.children[f[0] - 1].firstChild && el.classList.contains("ProseMirror-focused");
      }, [a, f]);
      await page.waitForTimeout(50); // ProseMirror reads selectionchange asynchronously
    };
    const choose = async (value: string) => {
      await heading.focus();
      await heading.selectOption(value);
    };
    /** Paragraphs `n` (1-based) are `tag`, every other block is still a <p>. */
    const expectOnly = async (tag: string, n: number[]) =>
      expect(await tags()).toEqual(Array.from({ length: 25 }, (_, i) => (n.includes(i + 1) ? tag : "p")));

    for (const level of ["3", "2", "4"]) {
      await select([21, 3], [21, 3]); // caret inside #21
      await choose(level);
      await expectOnly(`h${level}`, [21]);
      await choose("0");
      await expectOnly("p", []);
    }
    // Root cause: a "caret" at the start of #21 that is really the range end-of-#20 -> start-of-#21 (tiny drag, Shift+click).
    await select([20, "Para 20".length], [21, 0]);
    await choose("3");
    await expectOnly("h3", [21]);
    await choose("0");
    // A real multi-block selection converts every selected block, for headings, lists and quotes.
    await select([20, 2], [22, 3]);
    await choose("5");
    await expectOnly("h5", [20, 21, 22]);
    await choose("0");
    await select([20, 7], [22, 0]);
    await page.getByRole("button", { name: "• List" }).click();
    await expect(body.locator("ul li")).toHaveText(["Para 21"]);
    await page.getByRole("button", { name: "• List" }).click();
    await select([21, 7], [22, 0]); // no text selected: the caret (head) is at the start of #22
    await page.getByRole("button", { name: "Quote" }).click();
    await expect(body.locator("blockquote")).toHaveText("Para 22");
    await page.getByRole("button", { name: "Quote" }).click();
    await expect(blocks).toHaveCount(25);

    // MG-218: the formatting toolbar stays visible below the sticky editor bar while the body scrolls, at every width.
    for (const width of [1280, 768, 375]) {
      await page.setViewportSize({ width, height: 720 });
      await body.evaluate((el) => el.lastElementChild!.scrollIntoView({ block: "end" }));
      const measure = () => page.evaluate(() => {
        const t = document.querySelector('[role="toolbar"][aria-label="Formatting"]')!.getBoundingClientRect();
        const bar = document.querySelector(".editor-bar")!.getBoundingClientRect();
        const title = document.getElementById("post-title")!.getBoundingClientRect();
        return { top: t.top, bottom: t.bottom, barBottom: bar.bottom, titleBottom: title.bottom, vh: innerHeight, overflow: document.documentElement.scrollWidth > innerWidth };
      });
      // The editor bar re-wraps on resize; the dock offset follows on the next frame (ResizeObserver).
      await expect.poll(async () => { const b = await measure(); return b.top - b.barBottom; }, { message: `${width}: toolbar below the editor bar` }).toBeGreaterThanOrEqual(-1);
      const box = await measure();
      expect(box.titleBottom, `${width}: page is scrolled past the title`).toBeLessThan(0);
      expect(box.bottom, `${width}: toolbar inside the viewport`).toBeLessThan(box.vh);
      expect(box.overflow, `${width}: no horizontal scroll`).toBe(false);
      await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
    }
    await page.setViewportSize({ width: 1280, height: 720 });
  });

  test("editor cannot reach admin-only pages", async () => {
    await page.goto(`${ADMIN}/users`);
    await page.getByLabel("Name").fill("Edie Editor");
    await page.getByLabel("Email").fill("editor@miyoglobal.test");
    await page.getByLabel(/^Temporary password/).fill("Editor-Passw0rd-123");
    await page.getByRole("button", { name: "Create user" }).click();
    await expect(page.getByText("User created")).toBeVisible();
    await page.getByRole("button", { name: "Log out" }).click();
    await expect(page).toHaveURL(/\/login$/);

    await page.getByLabel("Email").fill("editor@miyoglobal.test");
    await page.getByLabel("Password").fill("Editor-Passw0rd-123");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("heading", { name: /Welcome/ })).toBeVisible();
    await page.goto(`${ADMIN}/users`);
    await expect(page.getByRole("heading", { name: "Users" })).toHaveCount(0);
  });
});

test("contact form delivers and rate limits", async ({ page }) => {
  await page.goto("/contact");
  await page.getByLabel("Your name").first().fill("Pat Tester");
  await page.getByLabel("Work email").fill("pat@example.com");
  await page.getByLabel("Role or capability").fill("A team of ten data engineers.");
  await page.getByRole("button", { name: "Send brief" }).click();
  await expect(page.getByText("Brief received")).toBeVisible();
  expect(mockCalls()).toContain("Talent brief from Pat Tester");
});

test("contact API rejects bad requests", async ({ request }) => {
  const origin = { Origin: "http://localhost:3111" };
  const form = { name: "Pat", email: "pat@example.com", message: "hello" };
  expect((await request.post("/api/contact", { multipart: form })).status()).toBe(403);
  expect((await request.post("/api/contact", { headers: origin, multipart: { ...form, email: "nope" } })).status()).toBe(422);
  const spam = await request.post("/api/contact", { headers: origin, multipart: { ...form, website: "http://spam" } });
  expect(await spam.json()).toEqual({ ok: true });
  expect(mockCalls()).not.toContain("spam");
  expect(mockCalls()).toContain("Zoho-enczapikey e2e-token");
  expect(mockCalls()).toContain('"reply_to":[{"address":"pat@example.com"');
  const statuses: number[] = [];
  for (let i = 0; i < 6; i++) statuses.push((await request.post("/api/contact", { headers: origin, multipart: form })).status());
  expect(statuses).toContain(429);
});

test("referral API requires origin, valid resume and attaches the secret", async ({ request }) => {
  const origin = { Origin: "http://localhost:3111" };
  const pdf = Buffer.from("%PDF-1.4\n").toString("base64");
  const payload = {
    referrerName: "R", referrerContact: "r@example.com", referrerPhone: "9999999999",
    candidateName: "C", candidateEmail: "c@example.com", candidatePhone: "8888888888",
    jobApplied: "Dev", jobId: "J1", jobDescription: "d", hmEmail: "h@example.com",
    resumeBase64: pdf, resumeMimeType: "application/pdf", resumeFileName: "cv.pdf", website: "",
  };
  expect((await request.post("/api/referral", { data: payload })).status()).toBe(403);
  const bad = await request.post("/api/referral", { headers: origin, data: { ...payload, resumeBase64: Buffer.from("hello world").toString("base64") } });
  expect(bad.status()).toBe(422);
  expect((await request.post("/api/referral", { headers: origin, data: { ...payload, extra: 1 } })).status()).toBe(422);
  const ok = await request.post("/api/referral", { headers: origin, data: payload });
  expect(ok.status()).toBe(200);
  expect(mockCalls()).toContain("APPS POST https://apps.test/exec HAS_SECRET");
});

test("static pages keep their URLs", async ({ request }) => {
  for (const p of ["/", "/about", "/employers", "/digital-solutions", "/case-studies", "/referrals", "/contact", "/privacy-policy", "/editorial-policy"]) {
    expect((await request.get(p)).status(), p).toBe(200);
  }
  const moved = await request.get("/staffing-solutions", { maxRedirects: 0 });
  expect(moved.status()).toBe(308);
  expect(moved.headers().location).toMatch(/\/employers$/);
  const old = await request.get("/about.html", { maxRedirects: 0 });
  expect(old.status()).toBe(308);
  const cased = await request.get("/About", { maxRedirects: 0 });
  expect(cased.status()).toBe(308);
  expect(cased.headers().location).toMatch(/\/about$/);
  const missing = await request.get("/nope");
  expect(missing.status()).toBe(404);
  expect(await missing.text()).toContain("<title>Page not found");
});

test("unknown blog URLs serve the branded 404 with a title and 404 status", async ({ request }) => {
  for (const p of ["/blog/no-such-post", "/blog/author/nobody", "/blog/category/nothing", "/blog/tag/nothing", "/blog/page/99", "/blog/page/x"]) {
    const res = await request.get(p);
    expect(res.status(), p).toBe(404);
    const html = await res.text();
    expect(html, p).toMatch(/<title>Page not found[^<]*<\/title>/);
    expect(html, p).toContain("This page has <em>moved on.</em>");
  }
  expect((await request.get("/blog/author/miyo-admin")).status()).toBe(200);
  expect((await request.get("/blog/category/staffing")).status()).toBe(200);
});

test("sign-in is rate limited and accounts lock after repeated failures", async ({ request }) => {
  const attempt = (email: string, ip: string) =>
    request.post(`${ADMIN}/api/auth/sign-in/email`, {
      headers: { Origin: ADMIN, "x-forwarded-for": ip },
      data: { email, password: "wrong-password-123" },
    });
  const statuses: number[] = [];
  for (let i = 0; i < 6; i++) statuses.push((await attempt("nobody@miyoglobal.test", "203.0.113.7")).status());
  expect(statuses.slice(0, 5)).not.toContain(429);
  expect(statuses[5]).toBe(429);
  for (let i = 0; i < 10; i++) expect((await attempt("locked@miyoglobal.test", `198.51.100.${i + 1}`)).status()).toBe(401);
  expect((await attempt("locked@miyoglobal.test", "198.51.100.200")).status()).toBe(429);
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const { rowCount } = await pool.query("select 1 from audit_log where action = 'auth.locked' and target = 'locked@miyoglobal.test'");
  await pool.end();
  expect(rowCount).toBe(1);
});

test("static pages use clean canonicals without redirects", async ({ request }) => {
  for (const p of ["about", "terms", "disclosure", "editorial-policy"]) {
    const html = await (await request.get(`/${p}`)).text();
    expect(html).toContain(`<link rel="canonical" href="http://localhost:3111/${p}"`);
    expect(html, p).toMatch(/<title>[^<]{30,60}<\/title>/);
    expect(html).not.toContain(".html\"");
  }
  const referrals = await (await request.get("/referrals")).text();
  expect(referrals).not.toContain("script.google.com");
  expect(referrals).not.toContain("s3cret");
});

test("no horizontal overflow on phones, tablets and desktop", async ({ page }) => {
  for (const width of [375, 768, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    for (const path of ["/blog", "/blog/gcc-staffing-guide-updated", "/terms", "/about"]) {
      await page.goto(path);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${path} at ${width}`).toBe(true);
    }
  }
});
