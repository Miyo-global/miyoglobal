import { describe, expect, it } from "vitest";
import { normalizeSheetJobs } from "./jobs";
import { expLabel, workModeLabel } from "./portal";

describe("portal display helpers", () => {
  it("labels experience ranges", () => {
    expect([expLabel(8, null), expLabel(3, 5), expLabel(5, 5), expLabel(null, 4), expLabel(null, null)]).toEqual(["8+ yrs", "3–5 yrs", "5+ yrs", "Up to 4 yrs", null]);
  });

  it("labels work modes", () => {
    expect(["hybrid", "onsite", "On-site", "remote", "", null].map(workModeLabel)).toEqual(["Hybrid", "On-site", "On-site", "Remote", null, null]);
  });

  it("carries the ATS feed's department, work mode and experience onto jobs", () => {
    const [job] = normalizeSheetJobs([{ jobId: "MG-1", role: "Data Engineer", location: "Bengaluru", status: "Open", department: "Engineering", workMode: "hybrid", expMin: 8 }]);
    expect(job).toMatchObject({ department: "Engineering", workMode: "Hybrid", experience: "8+ yrs" });
  });
});
