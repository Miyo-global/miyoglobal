/**
 * Authored copy for the candidate side of the site: /jobs, job hubs, job detail, /candidates, /candidates/register,
 * /candidates/resources and /careers. Plain language, no numbers, no claims beyond src/content/site.ts.
 * Facts (notice, email, approach points) are imported from site.ts, never restated here.
 */
import type { PageDef } from "@/lib/meta";

export const JOBS_PAGE: PageDef = {
  path: "/jobs",
  title: "Jobs in India & the UAE: Search Open Roles | MIYO Global",
  description:
    "Search open roles from MIYO Global across technology, GCC, healthcare, AI data and operations in India and the UAE. Filter by sector, city, type and level.",
  crumbs: [{ name: "Jobs", href: "/jobs" }],
  og: { title: "Search open roles", eyebrow: "Jobs" },
  type: "SearchResultsPage",
};

export const JOBS_COPY = {
  eyebrow: "Open roles · India & the UAE",
  lead: "Every role here is a live mandate we are hiring for. Filter by sector, city, type and level, then apply with your CV in a few minutes.",
  sampleBanner: "Sample roles shown for illustration.",
  sampleBannerText: "Roles marked Sample are illustrative, so you can see how the board works. They cannot receive applications.",
  unavailable: "Live roles are temporarily unavailable.",
  unavailableText: "Our live list could not be loaded just now. Please check back shortly, or register your CV and we will contact you when a matching role opens.",
  emptyTitle: "No roles match these filters",
  emptyText: "Try fewer filters or a broader search term. You can also register your CV and we will contact you when a matching role opens.",
  bySector: "Roles by sector",
  byCity: "Roles by city",
};

export const HUB_COPY = {
  sectorLead: (name: string) => `Open ${name.toLowerCase()} roles we are hiring for across India and the UAE. Each one links to the full description and a short application.`,
  cityLead: (name: string) => (name === "Remote" ? "Open roles that can be done remotely. Each one links to the full description and a short application." : `Open roles based in or around ${name}. Each one links to the full description and a short application.`),
  emptyText: "No roles are open here right now. Register your CV and we will contact you when a matching role opens.",
};

/** What happens after you apply. Plain steps, no durations. */
export const HIRING_STEPS = [
  { step: "Apply", text: "Send your CV with the short form on this page." },
  { step: "Screening conversation", text: "A recruiter talks through the role, your experience and what you are looking for." },
  { step: "Interviews", text: "You meet the hiring team. We tell you the format before each round." },
  { step: "Offer", text: "If it is a match, you receive an offer to review before you decide." },
] as const;

export const CLOSED_COPY = {
  title: "This role is no longer open",
  lead: "The role at this address has been filled or closed. Similar roles that are open now are listed below, or you can register your CV for the next one.",
};

export const UNAVAILABLE_COPY = {
  title: "This role cannot be shown right now",
  lead: "Our live list of roles could not be loaded just now. Please try again shortly, or browse the roles we can show.",
};

export const CANDIDATES_PAGE: PageDef = {
  path: "/candidates",
  title: "For Candidates: Find Your Next Role in India & the UAE",
  description:
    "Search open roles, register your CV and learn how MIYO Global hires: register, we match, interview, offer. Roles in technology, GCC, healthcare and AI data.",
  crumbs: [{ name: "Candidates", href: "/candidates" }],
  og: { title: "Find your next role", eyebrow: "Candidates" },
};

/** "How MIYO works for you": no claims, no timings. */
export const CANDIDATE_STEPS = [
  { step: "Register", text: "Apply to a role or register your CV once. Tell us the work you want and where you want to do it." },
  { step: "We match", text: "When a mandate fits your experience, a recruiter gets in touch to talk it through with you first." },
  { step: "Interview", text: "With your agreement, we put you forward and help you prepare for each conversation with the hiring team." },
  { step: "Offer", text: "If it is a match, you receive an offer to review before you decide." },
] as const;

export const REGISTER_PAGE: PageDef = {
  path: "/candidates/register",
  title: "Register Your CV with MIYO Global | Candidates India & UAE",
  description:
    "Register once with MIYO Global and hear about roles that fit your experience in India and the UAE. Short form, optional CV upload for senior candidates.",
  crumbs: [
    { name: "Candidates", href: "/candidates" },
    { name: "Register", href: "/candidates/register" },
  ],
  og: { title: "Register your CV", eyebrow: "Candidates" },
};

export const REGISTER_COPY = {
  lead: "Tell us what you do and where you want to work. When a role fits your experience, a recruiter gets in touch to talk it through.",
  seniorNote: "Senior candidates can skip the CV. Add a line about your current role and we will arrange a conversation instead.",
  dataUse: [
    "We use what you send to match you to roles and to contact you about them.",
    "It is shared only within the MIYO Global group entities and the email service that delivers it, never with advertisers or data brokers.",
    "If you go forward for a role, we may give you recruitment-specific privacy terms during the process.",
  ],
};

export const RESOURCES_PAGE: PageDef = {
  path: "/candidates/resources",
  title: "CV, Interview and Safe-Hiring Tips for Candidates | MIYO",
  description:
    "Plain-language tips from MIYO Global on writing a clear CV, preparing for interviews and spotting recruitment fraud, plus links to longer guides on our blog.",
  crumbs: [
    { name: "Candidates", href: "/candidates" },
    { name: "Resources", href: "/candidates/resources" },
  ],
  og: { title: "Candidate resources", eyebrow: "Candidates" },
};

export const RESOURCES = [
  {
    id: "cv",
    title: "Writing a clear CV",
    tips: [
      "Lead with a short summary: the work you do, the tools or domains you know best, and the kind of role you want next.",
      "List recent roles first. For each, say what you were responsible for and what changed because of your work.",
      "Name the platforms, modules or methods you have used in practice, not ones you have only read about.",
      "Keep the layout simple so it reads well on screen and in applicant systems. A PDF or DOCX file works best.",
      "Check dates, job titles and contact details before you send it.",
    ],
  },
  {
    id: "interview",
    title: "Preparing for interviews",
    tips: [
      "Read the role description again and pick a few examples from your work that match what it asks for.",
      "Explain your examples simply: the situation, what you did, and what happened as a result.",
      "Prepare questions about the team, the work in the first months and how success is judged.",
      "For video interviews, test your connection, camera and audio beforehand and find a quiet place.",
      "If something is unclear about the process, ask your recruiter. That is what we are there for.",
    ],
  },
  {
    id: "safe-hiring",
    title: "Staying safe while you look",
    tips: [
      "Genuine recruiters do not ask you to pay for an interview, a job offer, training or a visa.",
      "Be careful with anyone who asks for original documents or bank details before a real offer.",
      "Check that emails come from the company's own domain and that the role appears on its website.",
      "If an offer feels rushed or too good to be true, pause and verify it before you reply.",
    ],
  },
] as const;

export const CAREERS_PAGE: PageDef = {
  path: "/careers",
  title: "Careers at MIYO Global: Work with Our Delivery Teams",
  description:
    "Careers at MIYO Global: how we work, how our own hiring runs, and how to register your interest in joining the team in Hyderabad or Ras Al Khaimah.",
  crumbs: [{ name: "Careers", href: "/careers" }],
  og: { title: "Careers at MIYO", eyebrow: "Careers" },
};

export const CAREERS_COPY = {
  lead: "MIYO Global builds and runs specialist teams for enterprises in India and the UAE. If you want to do that work with us, register your interest below.",
  noOpenings: "We do not publish a list of internal openings at the moment. Register your interest and we will contact you when a role on our own team fits.",
  hiringSteps: [
    { step: "Register interest", text: "Send the short form with a note on the work you want to do." },
    { step: "Conversation", text: "When a role on our team fits, we arrange a first conversation." },
    { step: "Interviews", text: "You meet the people you would work with." },
    { step: "Offer", text: "If it is a match, you receive an offer to review." },
  ],
};
