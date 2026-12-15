import "server-only";
import type { Job } from "@/lib/jobs";

/**
 * SAMPLE roles: illustrative only, to make the board and filters demonstrable on staging.
 * Loaded only when NEXT_PUBLIC_SHOW_SAMPLE_JOBS=true (staging). Never in production, never in sitemaps,
 * never with JobPosting markup, always noindex, always shown with the Sample badge. No salaries.
 */
type Seed = [ref: string, title: string, sector: Job["sector"], location: string, cities: Job["cities"], type: Job["type"], level: Job["level"], summary: string, resp: string[], req: string[]];

const seeds: Seed[] = [
  ["001", "Platform Engineer (Cloud)", "technology", "Hyderabad", ["hyderabad"], "permanent", "senior", "Build and run cloud platform services for an enterprise engineering team.", ["Own infrastructure-as-code for shared services", "Improve deployment pipelines and observability", "Partner with product teams on reliability"], ["Hands-on experience with a major cloud provider", "Infrastructure-as-code and CI/CD experience", "Clear written communication"]],
  ["002", "Data Engineer", "technology", "Bengaluru", ["bengaluru"], "contract", "mid", "Design and maintain data pipelines feeding analytics and machine-learning workloads.", ["Build batch and streaming pipelines", "Model data for analytics teams", "Monitor data quality"], ["SQL and one of Python, Scala or Java", "Experience with a modern data warehouse", "Comfort with code review and testing"]],
  ["003", "Engineering Manager, GCC", "gcc-captive-centres", "Hyderabad", ["hyderabad"], "permanent", "leadership", "Lead an early engineering team inside a new capability centre and hire the first squads.", ["Hire and lead the first engineering squads", "Set delivery rituals with the parent organisation", "Report on ramp-up milestones"], ["Experience leading engineering teams", "Experience working with global stakeholders", "Hiring experience"]],
  ["004", "Site Operations Lead, GCC", "gcc-captive-centres", "Pune", ["pune"], "permanent", "senior", "Run day-to-day operations for a capability centre during build-out.", ["Coordinate facilities, IT and onboarding", "Track the centre's ramp plan", "Work with HR on compliance"], ["Operations experience in a GCC or shared-services centre", "Vendor coordination experience"]],
  ["005", "Clinical Reviewer (MBBS)", "healthcare-life-sciences", "Remote", ["remote"], "contract", "mid", "Review AI-generated health content for safety and accuracy.", ["Assess answers against clinical guidance", "Flag unsafe or inaccurate content", "Write short review notes"], ["MBBS or equivalent medical qualification", "Strong written English", "Attention to detail"]],
  ["006", "Medical Coder", "healthcare-life-sciences", "Chennai", ["chennai"], "contract-to-hire", "associate", "Code clinical documentation accurately for a healthcare client.", ["Assign codes from clinical records", "Meet quality checks", "Raise documentation queries"], ["Medical coding training or certification", "Familiarity with clinical terminology"]],
  ["007", "Multilingual Data Annotator (Arabic)", "ai-data-localization", "Ras Al Khaimah", ["ras-al-khaimah"], "contract", "associate", "Label and validate Arabic text and image data for AI training.", ["Label data to written guidelines", "Pass daily quality checks", "Report unclear cases"], ["Native-level Arabic", "Good English reading comprehension", "Consistency on repetitive tasks"]],
  ["008", "Localization QA Specialist", "ai-data-localization", "Noida", ["noida"], "contract", "mid", "Run linguistic quality assurance on localized product content.", ["Review translated strings in context", "Log and track LQA issues", "Maintain terminology"], ["Native-level fluency in a target language", "LQA or translation review experience"]],
  ["009", "Prompt and Response Evaluator", "ai-data-localization", "Remote", ["remote"], "contract", "associate", "Evaluate and rate AI model responses against quality guidelines.", ["Rate responses for accuracy and helpfulness", "Write rationales", "Follow evolving guidelines"], ["Excellent written English", "Analytical reading", "Reliable home setup"]],
  ["010", "Talent Acquisition Partner", "business-operations", "Hyderabad", ["hyderabad"], "permanent", "mid", "Run end-to-end hiring for technology and operations roles.", ["Manage requisitions with hiring managers", "Source and screen candidates", "Keep the ATS current"], ["Recruitment experience in technology hiring", "Stakeholder management"]],
  ["011", "Delivery Manager, Managed Teams", "business-operations", "Bengaluru", ["bengaluru"], "permanent", "senior", "Own delivery, reporting and quality for a managed pod.", ["Run delivery cadence and reporting", "Manage escalations", "Track quality metrics"], ["Delivery or project management experience", "Client-facing communication"]],
  ["012", "QA Automation Engineer", "technology", "Chennai", ["chennai"], "contract-to-hire", "mid", "Automate regression testing for enterprise applications.", ["Write and maintain automated tests", "Integrate tests into CI", "Triage defects"], ["Test automation experience", "One programming language", "API testing"]],
  ["013", "Solutions Architect", "technology", "Dubai", ["dubai"], "permanent", "senior", "Shape technical solutions for enterprise clients in the UAE.", ["Lead solution design workshops", "Write architecture documents", "Support delivery teams"], ["Solution architecture experience", "Client-facing communication"]],
  ["014", "Trust and Safety Analyst", "ai-data-localization", "Hyderabad", ["hyderabad"], "contract", "associate", "Review content against policy and escalate harmful material.", ["Apply policy playbooks", "Escalate edge cases", "Contribute to policy feedback"], ["Sound judgement", "Fluency in English and one Indian language"]],
];

export const SAMPLE_JOBS: Job[] = seeds.map(([n, title, sector, location, cities, type, level, summary, responsibilities, requirements]) => ({
  id: `SAMPLE-${n}`,
  ref: `SAMPLE-${n}`,
  slug: `sample-${n}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/-+$/, "")}`,
  title,
  sector,
  location,
  cities,
  type,
  level,
  postedAt: null,
  validThrough: null,
  summary,
  body: [{ kind: "p", text: summary }],
  responsibilities,
  requirements,
  isSample: true,
  derived: [],
}));
