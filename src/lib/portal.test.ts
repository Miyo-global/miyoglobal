import { describe, expect, it } from "vitest";
import { normalizeSheetJobs } from "./jobs";
import { expLabel, screeningAnswer, fmtSlot, fmtSlotRange, fmtUpdated, workModeLabel } from "./portal";

describe("portal display helpers", () => {
  it("labels experience ranges", () => {
    expect([expLabel(8, null), expLabel(3, 5), expLabel(5, 5), expLabel(null, 4), expLabel(null, null)]).toEqual(["8+ yrs", "3–5 yrs", "5+ yrs", "Up to 4 yrs", null]);
  });

  it("labels work modes", () => {
    expect(["hybrid", "onsite", "On-site", "remote", "", null].map(workModeLabel)).toEqual(["Hybrid", "On-site", "On-site", "Remote", null, null]);
  });

  it("formats times in IST", () => {
    expect(fmtSlot("2026-12-09T09:30:00Z")).toBe("9 Dec 2026 · 3:00 PM IST");
    expect(fmtSlotRange("2026-12-09T09:30:00Z", "2026-12-09T10:30:00Z")).toBe("Wednesday, 9 Dec 2026 · 3:00 PM – 4:00 PM IST");
    expect(fmtUpdated("2026-12-09T05:00:00Z", new Date("2026-12-09T15:00:00Z"))).toBe("Today, 10:30 AM");
    expect(fmtUpdated("2026-12-01T05:00:00Z", new Date("2026-12-09T15:00:00Z"))).toBe("1 Dec 2026");
  });

  it("carries the ATS feed's department, work mode and experience onto jobs", () => {
    const [job] = normalizeSheetJobs([{ jobId: "MG-1", role: "Data Engineer", location: "Bengaluru", status: "Open", department: "Engineering", workMode: "hybrid", expMin: 8 }]);
    expect(job).toMatchObject({ department: "Engineering", workMode: "Hybrid", experience: "8+ yrs" });
  });
});

describe("screeningAnswer", () => {
  const q = (kind: "text" | "number" | "yesno", required = true) => ({ id: "q1", question: "Q?", kind, required });
  it("enforces required answers and kinds", () => {
    expect(screeningAnswer(q("text"), "  five years ")).toBe("five years");
    expect(screeningAnswer(q("text"), " ")).toBeNull();
    expect(screeningAnswer(q("text", false), "")).toBe("");
    expect(screeningAnswer(q("number"), "4.5")).toBe("4.5");
    expect(screeningAnswer(q("number"), "four")).toBeNull();
    expect(screeningAnswer(q("yesno"), "Yes")).toBe("Yes");
    expect(screeningAnswer(q("yesno"), "maybe")).toBeNull();
  });
});
