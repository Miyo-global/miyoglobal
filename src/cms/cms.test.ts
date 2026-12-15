import { describe, expect, it } from "vitest";
import { sameDatabase } from "../server/cms-promote-core";
import { coerceObject, imageUrls, validate, type Field } from "./fields";
import { companySection, homeSection, leadershipSection, officesSection, photosSection, SECTIONS } from "./sections";

describe("sections", () => {
  it.each(SECTIONS.map((s) => [s.key, s] as const))("%s: the shipped wording passes its own validation", (_, s) => {
    const res = validate(s.fields, s.defaults, s.defaults);
    expect(res.ok ? [] : res.issues).toEqual([]);
  });

  it("has unique keys", () => {
    expect(new Set(SECTIONS.map((s) => s.key)).size).toBe(SECTIONS.length);
  });
});

describe("coerceObject", () => {
  it("returns the defaults when nothing is stored", () => {
    expect(coerceObject(companySection.fields, {}, companySection.defaults)).toEqual(companySection.defaults);
  });

  it("uses stored values and falls back per field when one is invalid", () => {
    const out = coerceObject(companySection.fields, { ctaTitle: "Hire with us", contactEmail: "not an email" }, companySection.defaults);
    expect(out.ctaTitle).toBe("Hire with us");
    expect(out.contactEmail).toBe(companySection.defaults.contactEmail);
  });

  it("keeps hidden keys and the count of fixed lists", () => {
    const out = coerceObject(officesSection.fields, { offices: [{ city: "Hyderabad (HQ)" }] }, officesSection.defaults);
    const offices = out.offices as Record<string, unknown>[];
    expect(offices).toHaveLength(officesSection.defaults.offices.length);
    expect(offices[0].city).toBe("Hyderabad (HQ)");
    expect(offices[0].countryCode).toBe("IN");
    expect(offices[1]).toEqual(officesSection.defaults.offices[1]);
  });

  it("drops invalid entries from open lists and adds item defaults", () => {
    const people = [{ name: "A Person", initials: "AP", role: "Director", bio: "Runs delivery." }, { name: "" }];
    const out = coerceObject(leadershipSection.fields, { people }, leadershipSection.defaults);
    expect(out.people).toEqual([{ group: "leadership", ...people[0] }]);
  });

  it("merges nested groups field by field", () => {
    const out = coerceObject(homeSection.fields, { hero: { title: "New heading" } }, homeSection.defaults);
    const hero = out.hero as typeof homeSection.defaults.hero;
    expect(hero.title).toBe("New heading");
    expect(hero.lead).toBe(homeSection.defaults.hero.lead);
  });
});

describe("validate", () => {
  it("rejects a fixed list that changes length", () => {
    const res = validate(officesSection.fields, { offices: officesSection.defaults.offices.slice(0, 1) }, officesSection.defaults);
    expect(res.ok).toBe(false);
  });

  it("reports the path of a bad field", () => {
    const res = validate(homeSection.fields, { ...homeSection.defaults, hero: { ...homeSection.defaults.hero, title: "" } }, homeSection.defaults);
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.issues[0].path).toBe("hero.title");
  });

  it("drops unknown top-level keys", () => {
    const res = validate(companySection.fields, { ...companySection.defaults, extra: 1 }, companySection.defaults);
    expect(res.ok && "extra" in res.value).toBe(false);
  });

  it("only accepts site paths or https links", () => {
    const f: Field[] = [{ type: "url", key: "u", label: "Link" }];
    expect(validate(f, { u: "javascript:alert(1)" }, {}).ok).toBe(false);
    expect(validate(f, { u: "//evil.example" }, {}).ok).toBe(false);
    expect(validate(f, { u: "/contact" }, {}).ok).toBe(true);
  });
});

describe("imageUrls", () => {
  it("finds chosen images", () => {
    const img = { url: "/media/0f8fad5b-d9cb-469f-a165-70867728950e.webp", alt: "Team", width: 1600, height: 1200 };
    expect(imageUrls(photosSection.fields, { ...photosSection.defaults, homeHero: img })).toEqual([img.url]);
  });
});

describe("sameDatabase", () => {
  it("treats pooled and direct Neon URLs of one branch as the same database", () => {
    expect(sameDatabase("postgres://u:p@ep-x-pooler.us-east-1.aws.neon.tech/neondb", "postgres://u:p@ep-x.us-east-1.aws.neon.tech/neondb")).toBe(true);
    expect(sameDatabase("postgres://u:p@ep-x.aws.neon.tech/neondb", "postgres://u:p@ep-y.aws.neon.tech/neondb")).toBe(false);
  });
});
