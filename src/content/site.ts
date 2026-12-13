/**
 * Every fact the marketing site states, in one place. Statistics, names, addresses, case metrics and legal lines are
 * carried over from the pre-redesign site word for word (see docs/REDESIGN_BASELINE.md); layout copy around them may change,
 * the facts may not. Anything illustrative lives elsewhere and is labelled Sample in the UI.
 */

export const CONTACT_EMAIL = "staffing@miyoglobal.com";
export const LINKEDIN_URL = "https://www.linkedin.com/company/miyo-global";
export const PRIME_LEARNING_URL = "https://primelearning.ae";
export const PRIME_LEARNING_STAFFING_URL = "https://primelearning.ae/staffing";

export const POSITIONING = "Enterprise staffing · India & the UAE";
export const HERO_LEAD =
  "MIYO Global helps enterprises and staffing partners stand up capability, from GCC build-outs and technology talent to managed digital delivery, under your brand and inside your process.";
export const CTA_LINE = "Start with a pilot role, a managed pod, or a GCC conversation. We come back with a plan and ramp-up timelines, fast.";
export const DEPLOY_CLAIM = "Specialist teams deployed in about two weeks";

export const RECRUITMENT_NOTICE =
  "MIYO Global never asks candidates for money, original documents, or cheques at any stage of hiring. If anyone requests these in our name, report it to staffing@miyoglobal.com.";

export const ENTITIES = "Miyo Global Private Limited (India) · Prime Assets Education & Training Ltd. (UAE), operating as Prime Learning.";

export const COOKIE_NOTE = "We use Google Analytics cookies to understand how visitors use this site, and no advertising cookies.";

/** The four proof numbers stated on the current home page. */
export const PROOF = [
  { value: 5, suffix: "", label: "India tech hubs" },
  { value: 4, suffix: "", label: "Engagement models" },
  { value: 120, suffix: "+", label: "Languages in digital delivery" },
  { value: 2, suffix: "", label: "Delivery regions" },
] as const;

export const INDIA_HUBS = ["Hyderabad", "Bangalore", "Pune", "Noida", "Chennai"] as const;

export const COMPLIANCE_INDIA = ["Contract Labour (R&A) Act", "EPF / ESI", "Shop & Establishment"] as const;

export type Office = {
  slug: "hyderabad" | "ras-al-khaimah";
  region: string;
  city: string;
  country: string;
  countryCode: "IN" | "AE";
  address: string;
  street: string;
  locality: string;
  regionName?: string;
  postalCode?: string;
  entity: string;
  covers: string;
  /** Position on the HYD-RAK route arc, in the 0-100 viewBox used by RouteArc. */
  arc: { x: number; y: number };
};

export const OFFICES: Office[] = [
  {
    slug: "hyderabad",
    region: "India · Operations HQ",
    city: "Hyderabad",
    country: "India",
    countryCode: "IN",
    address: "MIYO Global Office (Trendz Trinity), Plot No. 21, Madhapur, Gafoornagar, Hyderabad, Telangana 500081",
    street: "MIYO Global Office (Trendz Trinity), Plot No. 21, Madhapur, Gafoornagar",
    locality: "Hyderabad",
    regionName: "Telangana",
    postalCode: "500081",
    entity: "Miyo Global Private Limited",
    covers: "Operations HQ. Delivery across Bangalore, Pune, Noida, and Chennai.",
    arc: { x: 82, y: 64 },
  },
  {
    slug: "ras-al-khaimah",
    region: "UAE",
    city: "Ras Al Khaimah",
    country: "United Arab Emirates",
    countryCode: "AE",
    address: "Prime Assets Education & Training Ltd., Office A, RAK DAO Business Centre, Al Riffa, Sheikh Mohammed Bin Zayed Road",
    street: "Office A, RAK DAO Business Centre, Al Riffa, Sheikh Mohammed Bin Zayed Road",
    locality: "Ras Al Khaimah",
    entity: "Prime Assets Education & Training Ltd., operating as Prime Learning",
    covers: "UAE delivery hub for MIYO Global and Prime Learning.",
    arc: { x: 18, y: 36 },
  },
];

export type Person = { initials: string; name: string; role: string; bio: string; group: "leadership" | "advisor" };

export const PEOPLE: Person[] = [
  {
    initials: "PR",
    name: "Prudvidhar Reddy",
    role: "Managing Director",
    bio: "Runs enterprise strategy and day-to-day operations across MIYO Global and allied businesses in India and the UAE. Owns P&L and operational governance.",
    group: "leadership",
  },
  {
    initials: "SR",
    name: "Sudheer Reddy",
    role: "Chief Executive Officer",
    bio: "Veteran operator who has built and led delivery at scale. Sets the bar for real outcomes and the standards for people, process, and quality.",
    group: "leadership",
  },
  {
    initials: "BS",
    name: "Biswajit Sircar",
    role: "Senior Director, HR",
    bio: "Talent-acquisition leader with over two decades building scalable hiring engines across cloud, AI, BFSI, and telecom, at volume across EMEA, APAC, and China.",
    group: "leadership",
  },
  {
    initials: "RR",
    name: "Rajesh Chandra Roy",
    role: "Vice President",
    bio: "Transition and transformation leader with 30+ years building learning ecosystems that enable enterprise change across Energy & Utilities, Financial Services, and Telecommunications. Leads capability building, LMS strategy, workforce AI readiness, and business continuity for mission-critical programmes.",
    group: "leadership",
  },
  {
    initials: "SS",
    name: "Shivji Srivastav",
    role: "Operation Head, Staff Augmentation",
    bio: "17+ years in business management, growth, and staffing solutions across India and the MEA region. Owns P&L across operations, workforce transitions, and IT rebadging, with end-to-end delivery for SI and product clients and MEA expansion through payroll and compliance partners.",
    group: "leadership",
  },
];

export type Metric = { value: string; label: string };
export type CaseStudy = {
  id: "healthcare" | "radiology" | "ai-data";
  ref: string;
  sector: string;
  discipline: string;
  title: string;
  summary: string;
  challenge: string;
  approach: string;
  outcome: string;
  metrics: [Metric, Metric, Metric];
  hero: Metric;
  industry: string;
};

/** The three case studies, with their metrics exactly as published. Challenge / Approach / Outcome reuse the published sentences. */
export const CASES: CaseStudy[] = [
  {
    id: "healthcare",
    ref: "DOSSIER 01",
    sector: "Healthcare & Life Sciences",
    discipline: "Clinical review",
    title: "Licensed US physicians reviewing AI-generated health answers",
    summary: "Licensed US physicians deployed to review AI-generated health answers. A 10-day pilot extended to three months on performance.",
    challenge: "A global AI services firm needed AI-generated health answers reviewed for safety and accuracy.",
    approach: "We vetted and deployed licensed US physicians to review the answers for safety and accuracy.",
    outcome: "A 10-day pilot extended to three months on performance.",
    metrics: [
      { value: "11", label: "Physicians" },
      { value: "2 wks", label: "Request to live" },
      { value: "3 mo", label: "Pilot extended" },
    ],
    hero: { value: "2 wks", label: "Request to live" },
    industry: "healthcare-life-sciences",
  },
  {
    id: "radiology",
    ref: "DOSSIER 02",
    sector: "Radiology · Imaging",
    discipline: "Clinical reporting",
    title: "Board-certified radiologists reporting CT and MRI studies",
    summary: "Board-certified radiologists producing comprehensive CT and MRI reports in English on the OneForma platform.",
    challenge: "The programme needed comprehensive CT and MRI reports in English, with full findings and impressions.",
    approach: "Board-certified radiologists produced the reports, delivered on the OneForma platform.",
    outcome: "3,750 CT and MRI reports at an average of 40 minutes per report.",
    metrics: [
      { value: "45", label: "Radiologists" },
      { value: "3,750", label: "CT & MRI reports" },
      { value: "40 min", label: "Avg per report" },
    ],
    hero: { value: "3,750", label: "CT & MRI reports" },
    industry: "healthcare-life-sciences",
  },
  {
    id: "ai-data",
    ref: "DOSSIER 03",
    sector: "AI Data Services",
    discipline: "Multilingual labelling",
    title: "Native-speaker contributors labelling multilingual text in images",
    summary: "100+ native-speaker contributors labeling multilingual text in images, held to a strict accuracy bar with daily checks.",
    challenge: "Multilingual text in images had to be labelled by native speakers, held to a strict accuracy bar.",
    approach: "We sourced, trained, and managed 100+ native-speaker contributors, with daily checks.",
    outcome: "95%+ accuracy held across 4 label types.",
    metrics: [
      { value: "100+", label: "Contributors" },
      { value: "95%+", label: "Accuracy held" },
      { value: "4", label: "Label types" },
    ],
    hero: { value: "95%+", label: "Accuracy held" },
    industry: "ai-data-localization",
  },
];

export const CASES_NOTE = "Delivered by our practice teams, led by the domain consultants on the About page.";

export const PROCESS = [
  { step: "Source", text: "Targeted sourcing across specialist networks to find the right people, fast." },
  { step: "Vet", text: "Role-specific testing, technical screening, and reference checks." },
  { step: "Deploy", text: "People work inside your tools, process, and platform, under your brand." },
  { step: "Manage", text: "Human-in-the-loop QA, escalation paths, and regular reporting." },
] as const;

export type Model = { name: string; line: string; manages: string; slas: string; bestFor: string; unit: string };

/** The four engagement models. Comparison cells restate the published one-liners; nothing new is promised. */
export const MODELS: Model[] = [
  {
    name: "Staff augmentation",
    line: "Vetted specialists embedded into your team, under your direction.",
    unit: "Per role",
    manages: "You direct the work",
    slas: "Your team",
    bestFor: "Filling specific roles inside an existing team",
  },
  {
    name: "Managed teams",
    line: "A full pod with our PM and QA layer. We own SLAs and reporting.",
    unit: "Per pod",
    manages: "Our PM and QA layer",
    slas: "MIYO Global",
    bestFor: "Outcomes delivered by a self-contained pod",
  },
  {
    name: "White-label",
    line: "Behind the scenes, under your brand. Your client sees your team.",
    unit: "Per engagement",
    manages: "MIYO Global, behind your brand",
    slas: "Agreed with you per engagement",
    bestFor: "Staffing partners serving their own clients",
  },
  {
    name: "Build-Operate-Transfer",
    line: "We stand up and run your centre, then transfer to full ownership on plan.",
    unit: "Per centre",
    manages: "MIYO Global, then you after transfer",
    slas: "MIYO Global until transfer",
    bestFor: "A capability centre you will own",
  },
];

/** Staffing capabilities as published on /staffing-solutions. */
export const CAPABILITIES = [
  {
    id: "gcc",
    name: "GCC & Captive Centres",
    line: "Turnkey talent mapping, leadership hiring, and team build-outs across Hyderabad, Bangalore, Pune, Noida, and Chennai, with a structured path from first hires to a scaled, independent centre.",
    points: ["Talent mapping and location strategy", "Leadership and anchor hires first", "Ramp plans with clear milestones", "Transfer to your ownership, planned from day one"],
  },
  {
    id: "technology",
    name: "IT & Technology Staffing",
    line: "Software engineers, data scientists, cloud architects, and product managers across modern stacks, screened with role-specific technical evaluation before you ever see a profile.",
    points: ["Cloud, data, AI, and platform engineering", "Contract, contract-to-hire, and direct hire", "Technical screening before submission", "Backout management with pre-screened alternates"],
  },
  { id: "executive-search", name: "Executive Search", line: "CXOs and functional leaders who understand local operations and global standards.", points: [] },
  { id: "high-volume", name: "High-Volume & Lateral", line: "Recruitment machinery for large funnels, without losing quality or time-to-hire.", points: [] },
  { id: "healthcare", name: "Healthcare & Clinical", line: "Licensed physicians, NPs and PAs, medical coders, and clinical reviewers, vetted and credentialed.", points: [] },
  { id: "surge", name: "Surge & Contract", line: "Flex capacity for launches, backlogs, and overflow from your own pipeline.", points: [] },
] as const;

export const WHY = [
  { title: "Execution-first", text: "We stand up teams and run them. Outcomes, not slideware." },
  { title: "End-to-end accountability", text: "One partner, one named delivery lead. No handoffs between vendors." },
  { title: "White-label by design", text: "We work under your brand. Your client sees your team." },
  { title: "Compliance shield", text: "Contract Labour (R&A) Act, EPF / ESI, and Shop & Establishment compliant." },
] as const;

export const APPROACH_POINTS = [
  "Vetted, domain-tested specialists",
  "Deployed in about two weeks",
  "Human-in-the-loop QA",
  "Named delivery ownership",
  "White-label by design",
  "Compliance-backed engagement",
] as const;

export const DIGITAL_LINES = [
  {
    id: "ai-data",
    name: "AI Data Services",
    title: "Data your models can learn from",
    line: "Native speakers and trained annotators collect, label, and validate multilingual training data inside your platform, held to strict accuracy with daily checks.",
    points: ["Data labeling & annotation", "Multilingual data collection", "Prompt & response evaluation", "RLHF / preference rating", "Red-teaming & safety review", "Data operations leads"],
  },
  {
    id: "localization",
    name: "Localization & Multilingual",
    title: "Products that read native in every market",
    line: "Full localization pipelines across 120+ languages, translation, review, LQA, terminology, and subtitling, with human review at every step and consistency built in.",
    points: ["Translation & transcreation", "Review & proofreading", "Localization QA (LQA)", "Terminology management", "Subtitling & OST / OCR", "Localization program management"],
  },
  {
    id: "healthcare-ai",
    name: "Healthcare AI & Trust & Safety",
    title: "High-stakes content, expertly reviewed",
    line: "Licensed clinicians review AI health output for safety and accuracy, and trained analysts run trust & safety operations across languages with clear policy playbooks.",
    points: ["Medical AI review & safety checks", "Health data structuring & QA", "Policy & content moderation", "Escalation workflows & reporting"],
  },
] as const;

export const TRAINING = {
  name: "Corporate Training · Prime Learning",
  title: "Upskill the teams behind the work",
  line: "Outcomes-driven, expert-led cohort programmes in AI, data, cloud, and leadership, delivered by Prime Learning across India, the UAE, and global markets.",
};

export type Faq = { q: string; a: string };

export const HOME_FAQ: Faq[] = [
  { q: "How fast can you deploy a team?", a: "Specialist teams are typically deployed in about two weeks from request to live. In our healthcare engagement, licensed physicians went live two weeks after the request." },
  {
    q: "What engagement models do you offer?",
    a: "Four: staff augmentation (specialists embedded under your direction), managed teams (a full pod with our PM and QA layer, where we own SLAs and reporting), white-label (delivered under your brand), and Build-Operate-Transfer for capability centres.",
  },
  { q: "How do you handle Indian labour-law compliance?", a: "Engagements are compliant with the Contract Labour (R&A) Act, EPF / ESI, and Shop & Establishment requirements." },
  { q: "Do you work under our brand?", a: "Yes. White-label is built into how we work: we deliver behind the scenes, under your brand, and your client sees your team." },
  {
    q: "Where are your offices?",
    a: "Our operations HQ is in Hyderabad, India, with delivery across Bangalore, Pune, Noida, and Chennai. Our UAE office is in Ras Al Khaimah, at the RAK DAO Business Centre.",
  },
  { q: "How do I start with a pilot?", a: "Start with a pilot role, a managed pod, or a GCC conversation. Send us a brief and we come back with a plan and ramp-up timelines." },
];

export const EMPLOYER_FAQ: Faq[] = [
  { q: "Which model should we start with?", a: "Most teams start with a pilot role or a managed pod. If you are planning a capability centre, start with a GCC conversation and we plan the build-out from the first leadership hires." },
  { q: "Who owns delivery?", a: "Every engagement has named delivery ownership. With managed teams, our PM and QA layer owns SLAs and reporting." },
  { q: "Can you work as a white-label partner?", a: "Yes. We work under your brand, inside your tools and process, so your client sees your team." },
  { q: "Which compliance requirements do you cover in India?", a: "Contract Labour (R&A) Act, EPF / ESI, and Shop & Establishment." },
];
