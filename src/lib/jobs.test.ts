import { describe, expect, it } from "vitest";
import { filterJobs, filtersToQuery, normalizeSheetJobs, paginate, parseFilters, statedType, type RawSheetJob } from "./jobs";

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

describe("normalizeSheetJobs with ATS rows", () => {
  // Shaped like GET {ATS_URL}/api/site/jobs: the sheet's fields plus contractType and workMode, no hmEmail.
  const ats: RawSheetJob[] = [
    { jobId: "MG-1234", role: "Senior Java Developer", location: "Hyderabad", description: "Build services.", status: "Open", createdDate: "2026-12-01", contractType: "c2h", workMode: "hybrid" },
    { jobId: "MG-1235", role: "Medical Coder", location: "Chennai", description: "Full-time role.", status: "Open", createdDate: "", contractType: "contract", workMode: "onsite" },
    { jobId: "MG-1236", role: "Data Analyst", location: "Remote", description: "Contract role.", status: "Open", createdDate: "", contractType: "" },
  ];
  const jobs = normalizeSheetJobs(ats);

  it("keeps the ATS reference as the job ref and slug suffix", () => {
    expect(jobs.map((j) => j.ref)).toEqual(["MG-1234", "MG-1235", "MG-1236"]);
    expect(jobs[0]).toMatchObject({ slug: "senior-java-developer-mg-1234", postedAt: "2026-12-01", cities: ["hyderabad"] });
  });

  it("uses the stated contract type over the description and does not mark it derived", () => {
    expect(jobs[0]).toMatchObject({ type: "contract-to-hire", derived: ["sector", "level"] });
    expect(jobs[1]).toMatchObject({ type: "contract", derived: ["sector"] });
    expect(jobs[2]).toMatchObject({ type: "contract", derived: ["sector", "type"] });
  });

  it("maps contract types minimally", () => {
    expect(["permanent", "Contract", "C2H", "contract-to-hire", "contract_to_hire", "freelance", null].map(statedType)).toEqual([
      "permanent",
      "contract",
      "contract-to-hire",
      "contract-to-hire",
      "contract-to-hire",
      null,
      null,
    ]);
  });
});

describe("normalizeSheetJobs", () => {
  const jobs = normalizeSheetJobs(rows);

  it("keeps open rows with a title and drops closed or untitled ones", () => {
    expect(jobs.map((j) => j.ref)).toEqual(["DM053", "DM054", "DM055", "DM056"]);
    expect(jobs.every((j) => !j.isSample)).toBe(true);
  });

  it("builds slugs that end with the sheet reference", () => {
    expect(jobs[0].slug).toBe("ormb-dm053");
    expect(jobs.every((j) => /-dm\d+(?:-\d+)?$/.test(j.slug))).toBe(true);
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

