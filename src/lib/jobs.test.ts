import { describe, expect, it } from "vitest";
import { isRealRefSlug } from "../app/(site)/jobs/_components/slugs";
import { filterJobs, filtersToQuery, normalizeSheetJobs, paginate, parseFilters, type RawSheetJob } from "./jobs";

// Shaped like real rows from the referral sheet (Apps Script getJobs).
const rows: RawSheetJob[] = [
  {
    jobId: "DM053",
    role: "ORMB",
    location: "Pune / Mumbai /TVM /Remote",
    description: "Role Overview:\nWe need an ORMB consultant for a billing programme.\n\nResponsibilities:\n• Configure ORMB pricing and billing\n• Work with business users\n  on requirements\n- Support go-live",
    status: "Open",
    createdDate: "",
  },
  { jobId: "DM054", role: "Senior Workday Integration Consultant", location: "Hyderabad", description: "Full-time role.\nBuild Workday integrations.", status: "Open", createdDate: "2026-11-20" },
  { jobId: "DM055", role: "Medical Coder", location: "Bangalore", description: "Contract role for a healthcare client.", status: "open", createdDate: "not a date" },
  { jobId: "DM040", role: "Closed Role", location: "Pune", description: "", status: "Closed", createdDate: "" },
  { jobId: "DM056", role: "ORMB", location: "Pune / Mumbai /TVM /Remote", description: "Second opening.", status: "Open", createdDate: "" },
  { jobId: "DM057", role: "", location: "Pune", description: "No title", status: "Open", createdDate: "" },
];

describe("normalizeSheetJobs", () => {
  const jobs = normalizeSheetJobs(rows);

  it("keeps open rows with a title and drops closed or untitled ones", () => {
    expect(jobs.map((j) => j.ref)).toEqual(["DM053", "DM054", "DM055", "DM056"]);
    expect(jobs.every((j) => !j.isSample)).toBe(true);
  });

  it("builds slugs that end with the sheet reference", () => {
    expect(jobs[0].slug).toBe("ormb-dm053");
    expect(jobs.every((j) => isRealRefSlug(j.slug))).toBe(true);
    expect(new Set(jobs.map((j) => j.slug)).size).toBe(jobs.length);
  });

  it("cleans the location and maps known cities", () => {
    expect(jobs[0].location).toBe("Pune / Mumbai / TVM / Remote");
    expect(jobs[0].cities).toEqual(["pune", "mumbai", "remote"]);
    expect(jobs[2].cities).toEqual(["bengaluru"]);
  });

  it("parses headings, paragraphs and bullet lists (with wrapped bullet lines)", () => {
    expect(jobs[0].body).toEqual([
      { kind: "h", text: "Role Overview" },
      { kind: "p", text: "We need an ORMB consultant for a billing programme." },
      { kind: "h", text: "Responsibilities" },
      { kind: "ul", items: ["Configure ORMB pricing and billing", "Work with business users on requirements", "Support go-live"] },
    ]);
    expect(jobs[0].summary).toBe("We need an ORMB consultant for a billing programme.");
  });

  it("derives sector, type and level conservatively and records what was derived", () => {
    expect(jobs[0]).toMatchObject({ sector: "technology", type: "not-stated", level: "not-stated", derived: ["sector"] });
    expect(jobs[1]).toMatchObject({ sector: "technology", type: "permanent", level: "senior", derived: ["sector", "type", "level"] });
    expect(jobs[2]).toMatchObject({ sector: "healthcare-life-sciences", type: "contract" });
  });

  it("keeps a posted date only when the sheet has a valid one", () => {
    expect(jobs[0].postedAt).toBeNull();
    expect(jobs[1].postedAt).toBe("2026-11-20");
    expect(jobs[2].postedAt).toBeNull();
  });
});

describe("isRealRefSlug", () => {
  it("matches sheet references only", () => {
    expect(isRealRefSlug("ormb-dm053")).toBe(true);
    expect(isRealRefSlug("ormb-dm053-2")).toBe(true);
    expect(isRealRefSlug("sample-001-data-engineer")).toBe(false);
    expect(isRealRefSlug("dm053-extra")).toBe(false);
  });
});

describe("parseFilters", () => {
  it("keeps known values and drops unknown ones", () => {
    expect(parseFilters({ q: "  workday ", sector: "technology", location: "atlantis", type: "contract", level: "boss", sort: "relevance", page: "2" })).toEqual({
      q: "workday",
      sector: "technology",
      location: undefined,
      type: "contract",
      level: undefined,
      sort: "relevance",
      page: 2,
    });
  });

  it("defaults sort and page, takes the first of repeated params and caps q", () => {
    const f = parseFilters({ sector: ["technology", "gcc-captive-centres"], q: "x".repeat(200), page: "abc" });
    expect(f.sector).toBe("technology");
    expect(f.sort).toBe("newest");
    expect(f.page).toBe(1);
    expect(f.q).toHaveLength(80);
  });

  it("round-trips through filtersToQuery", () => {
    const f = parseFilters({ q: "ormb", location: "pune", page: "1" });
    expect(filtersToQuery(f)).toBe("?q=ormb&location=pune");
    expect(filtersToQuery(f, { location: undefined, page: 3 })).toBe("?q=ormb&page=3");
  });
});

describe("filterJobs", () => {
  const jobs = normalizeSheetJobs(rows);

  it("filters by sector, city, type and level", () => {
    expect(filterJobs(jobs, { sector: "technology" }).map((j) => j.ref)).toEqual(["DM056", "DM054", "DM053"]);
    expect(filterJobs(jobs, { location: "remote" }).map((j) => j.ref)).toEqual(["DM056", "DM053"]);
    expect(filterJobs(jobs, { type: "contract" }).map((j) => j.ref)).toEqual(["DM055"]);
    expect(filterJobs(jobs, { level: "senior", sector: "technology" }).map((j) => j.ref)).toEqual(["DM054"]);
    expect(filterJobs(jobs, { sector: "ai-data-localization" })).toEqual([]);
  });

  it("requires every search term and ranks title matches first for relevance", () => {
    expect(filterJobs(jobs, { q: "workday hyderabad" }).map((j) => j.ref)).toEqual(["DM054"]);
    expect(filterJobs(jobs, { q: "ormb zzz" })).toEqual([]);
    expect(filterJobs(jobs, { q: "billing", sort: "relevance" }).map((j) => j.ref)).toEqual(["DM053"]);
  });

  it("sorts newest first by posted date, then by reference", () => {
    expect(filterJobs(jobs, {}).map((j) => j.ref)).toEqual(["DM056", "DM055", "DM054", "DM053"]);
  });

  it("paginates and clamps the page", () => {
    expect(paginate(jobs, 9, 3)).toMatchObject({ page: 2, pages: 2, total: 4 });
    expect(paginate([], 1).pages).toBe(1);
  });
});

describe("jobSitemapUrls", async () => {
  const { jobSitemapUrls } = await import("../app/sitemap.xml/urls");
  const real = normalizeSheetJobs(rows);
  const sample = { ...real[0], slug: "sample-role-sample-001", isSample: true };

  it("lists real roles only, never samples", () => {
    const locs = jobSitemapUrls([...real, sample]).map((u) => u.loc);
    for (const j of real) expect(locs).toContain(`/jobs/${j.slug}`);
    expect(locs).not.toContain(`/jobs/${sample.slug}`);
  });

  it("includes a hub only when it has at least three real roles", () => {
    const locs = jobSitemapUrls(real).map((u) => u.loc);
    // Pune: DM053 + DM056 only (2 real roles), so it stays out.
    expect(locs).not.toContain("/jobs/location/pune");
    const three = [...real, { ...real[0], id: "x", ref: "DM099", slug: "ormb-dm099" }];
    expect(jobSitemapUrls(three).map((u) => u.loc)).toContain("/jobs/location/pune");
  });
});
