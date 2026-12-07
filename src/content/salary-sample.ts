/**
 * SAMPLE SALARY DATA. ILLUSTRATIVE ONLY. NOT MIYO MARKET DATA.
 *
 * MIYO Global has not published a salary dataset. Every figure below is generated from round, made-up numbers
 * (one round median per role and currency, a round multiplier per city, quartiles at fixed ratios, rounded again)
 * purely so the salary-guide module can be designed and tested. None of it is research, survey or placement data,
 * and none of it may be quoted as fact. The page that renders it shows a SampleBadge and the line
 * "Illustrative sample data, not MIYO market data", and is noindex in every environment.
 *
 * Replace this file when CONTENT_NEEDED.md item "Real salary dataset" is delivered.
 */

export const SALARY_SAMPLE_NOTICE = "Illustrative sample data, not MIYO market data.";

export type Currency = "INR" | "AED";

export type SalaryCity = { slug: string; name: string; country: "India" | "UAE"; currency: Currency; factor: number };
export type SalaryRole = { slug: string; name: string; level: string; medianInr: number; medianAed: number };
export type SalaryBand = { lower: number; median: number; upper: number; currency: Currency };

/** Round illustrative multipliers, not observed differences between cities. */
export const SALARY_CITIES: SalaryCity[] = [
  { slug: "hyderabad", name: "Hyderabad", country: "India", currency: "INR", factor: 1 },
  { slug: "bengaluru", name: "Bengaluru", country: "India", currency: "INR", factor: 1.1 },
  { slug: "pune", name: "Pune", country: "India", currency: "INR", factor: 0.95 },
  { slug: "noida", name: "Noida", country: "India", currency: "INR", factor: 0.95 },
  { slug: "chennai", name: "Chennai", country: "India", currency: "INR", factor: 0.9 },
  { slug: "dubai", name: "Dubai", country: "UAE", currency: "AED", factor: 1 },
  { slug: "ras-al-khaimah", name: "Ras Al Khaimah", country: "UAE", currency: "AED", factor: 0.85 },
];

/** One round median per role: INR per annum for Indian cities, AED per annum for UAE cities. Made-up numbers. */
export const SALARY_ROLES: SalaryRole[] = [
  { slug: "software-engineer", name: "Software engineer", level: "Mid level", medianInr: 1_200_000, medianAed: 240_000 },
  { slug: "data-engineer", name: "Data engineer", level: "Mid level", medianInr: 1_400_000, medianAed: 260_000 },
  { slug: "cloud-architect", name: "Cloud architect", level: "Senior", medianInr: 3_000_000, medianAed: 420_000 },
  { slug: "oracle-functional-consultant", name: "Oracle functional consultant", level: "Mid level", medianInr: 1_600_000, medianAed: 300_000 },
  { slug: "workday-consultant", name: "Workday consultant", level: "Mid level", medianInr: 1_800_000, medianAed: 320_000 },
  { slug: "product-manager", name: "Product manager", level: "Senior", medianInr: 2_800_000, medianAed: 400_000 },
  { slug: "hr-business-partner", name: "HR business partner", level: "Mid level", medianInr: 1_000_000, medianAed: 220_000 },
];

const STEP: Record<Currency, number> = { INR: 50_000, AED: 5_000 };
const round = (n: number, c: Currency) => Math.round(n / STEP[c]) * STEP[c];

/** Lower quartile at 0.8x and upper quartile at 1.25x the median: fixed illustrative ratios, not a distribution. */
export function sampleBand(role: SalaryRole, city: SalaryCity): SalaryBand {
  const c = city.currency;
  const median = round((c === "INR" ? role.medianInr : role.medianAed) * city.factor, c);
  return { lower: round(median * 0.8, c), median, upper: round(median * 1.25, c), currency: c };
}

export type Position = "below" | "lower" | "upper" | "above";

/** Where a figure sits against a sample band. Boundaries: below LQ, LQ to median, median to UQ, above UQ. */
export function positionIn(band: SalaryBand, pay: number): Position {
  if (pay < band.lower) return "below";
  if (pay < band.median) return "lower";
  if (pay <= band.upper) return "upper";
  return "above";
}
