import { describe, expect, it } from "vitest";
import { fromExperience, parsePhone, phoneError } from "./profile-options";
import {
  normalizeLinkedIn,
  validateProfile,
  type ProfileInput,
} from "./profile-schema";

const good: Partial<ProfileInput> = {
  fullName: "Asha  Rao",
  phoneCountry: "IN",
  phone: "98765 43210",
  expYears: "4",
  expMonths: "6",
  currentTitle: "Oracle HCM Consultant",
  noticePeriodDays: "30",
  location: "hyderabad",
  preferredLocations: "Bengaluru, Remote, bengaluru",
  currentCtc: "8 to 12 LPA",
  expectedCtc: "12 to 18 LPA",
  linkedinUrl: "www.linkedin.com/in/asha-rao/?trk=x",
  qualification: "B.E. / B.Tech",
  university: "JNTU Hyderabad",
  graduationYear: "2019",
  skills: "Oracle HCM Cloud, SQL, sql",
  consent: "on",
};

describe("validateProfile", () => {
  it("accepts a full profile and normalises it", () => {
    const r = validateProfile(good, { needConsent: true });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.data).toMatchObject({
      fullName: "Asha Rao",
      phone: "+91 9876543210",
      experienceYears: 4.5,
      location: "Hyderabad",
      preferredLocations: ["Bengaluru", "Remote"],
      linkedinUrl: "https://www.linkedin.com/in/asha-rao/",
      skills: ["Oracle HCM Cloud", "SQL"],
    });
  });

  it("reports every bad field", () => {
    const r = validateProfile(
      {
        ...good,
        fullName: "1",
        phone: "12345",
        expYears: "",
        noticePeriodDays: "7",
        expectedCtc: "lots",
        linkedinUrl: "https://example.com/me",
        qualification: "",
        graduationYear: "1900",
        skills: "",
        consent: "",
      },
      { needConsent: true },
    );
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(Object.keys(r.errors).sort()).toEqual(
      [
        "consent",
        "expYears",
        "expectedCtc",
        "fullName",
        "graduationYear",
        "linkedinUrl",
        "noticePeriodDays",
        "phone",
        "qualification",
        "skills",
      ].sort(),
    );
  });

  it("lets freshers skip the designation and skips consent once given", () => {
    const r = validateProfile(
      { ...good, expYears: "0", expMonths: "0", currentTitle: "", consent: "" },
      { needConsent: false },
    );
    expect(r.ok).toBe(true);
  });

  it("needs a designation with experience", () => {
    const r = validateProfile(
      { ...good, currentTitle: "" },
      { needConsent: false },
    );
    expect(r.ok ? null : r.errors.currentTitle).toBeTruthy();
  });
});

describe("phone", () => {
  it("checks length and Indian mobile prefix", () => {
    expect(phoneError("IN", "9876543210")).toBeNull();
    expect(phoneError("IN", "09876543210")).toBeNull();
    expect(phoneError("IN", "5876543210")).toMatch(/start with/);
    expect(phoneError("AE", "501234567")).toBeNull();
    expect(phoneError("QA", "501234567")).toMatch(/8 digits/);
    expect(phoneError("US", "415555010")).toMatch(/10 digits/);
  });
  it("parses stored and legacy numbers", () => {
    expect(parsePhone("+971 501234567")).toEqual({
      iso: "AE",
      national: "501234567",
    });
    expect(parsePhone("+91-98765 43210")).toEqual({
      iso: "IN",
      national: "9876543210",
    });
    expect(parsePhone("919876543210")).toEqual({
      iso: "IN",
      national: "9876543210",
    });
    expect(parsePhone(null)).toEqual({ iso: "IN", national: "" });
  });
});

it("round-trips experience", () => {
  expect(fromExperience(4.5)).toEqual({ years: 4, months: 6 });
  expect(fromExperience(2.92)).toEqual({ years: 2, months: 11 });
  expect(normalizeLinkedIn("http://in.linkedin.com/in/x")).toBe(
    "https://in.linkedin.com/in/x",
  );
});
