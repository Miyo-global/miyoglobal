/**
 * Authored layout copy for the home page. Facts (numbers, names, addresses, case metrics) stay in site.ts; this file only
 * arranges and phrases them. Every "You commit / You keep" line restates CTA_LINE and MODELS; no new claims.
 */
import type { PageDef } from "@/lib/meta";

export const HOME_DEF: PageDef = {
  path: "/",
  // 54 characters
  title: "MIYO Global | Enterprise Staffing in India and the UAE",
  // 158 characters
  description:
    "Enterprise hiring, executive search and managed teams from Hyderabad and Ras Al Khaimah, with specialist teams deployed in about two weeks. Search open roles.",
  og: { title: "Build teams that own outcomes.", eyebrow: "Enterprise staffing · India & the UAE" },
};

export const TRUST_LINE = ["India and the UAE", "Hyderabad and Ras Al Khaimah", "Specialist teams deployed in about two weeks"] as const;

export const DOORS = {
  hiring: { label: "I'm hiring", text: "Tell us the role, the team or the centre. We come back with a plan and ramp-up timelines." },
  looking: { label: "I'm looking for a role", text: "Search open roles across India and the UAE, or leave your CV with us." },
};

export type HireColumn = { index: string; name: string; scope: string; links: { label: string; href: string }[] };

export const HOW_WE_HIRE: HireColumn[] = [
  {
    index: "A",
    name: "Specialist hiring",
    scope: "Permanent, contract, high-volume, and healthcare and clinical roles, screened before you see a profile.",
    links: [
      { label: "Permanent hiring", href: "/employers/permanent-hiring" },
      { label: "Contract staffing", href: "/employers/contract-staffing" },
      { label: "High-volume hiring and RPO", href: "/employers/rpo" },
      { label: "Healthcare and clinical", href: "/industries/healthcare-life-sciences" },
    ],
  },
  {
    index: "B",
    name: "Executive search",
    scope: "CXOs and functional leaders who understand local operations and global standards.",
    links: [{ label: "Executive search", href: "/employers/executive-search" }],
  },
  {
    index: "C",
    name: "Managed teams and GCC",
    scope: "Staff augmentation, managed pods, white-label delivery and Build-Operate-Transfer for capability centres.",
    links: [
      { label: "Engagement models", href: "/employers" },
      { label: "GCC build-out and Build-Operate-Transfer", href: "/employers/gcc-build-out" },
    ],
  },
];

/** Derived from CTA_LINE ("a pilot role, a managed pod, or a GCC conversation") and the MODELS one-liners. */
export const LADDER = [
  {
    name: "Pilot role",
    text: "One role, filled with a vetted specialist embedded in your team.",
    commit: "A single role to start",
    keep: "Direction of the work: the specialist works under your direction",
    href: "/employers/request-talent",
  },
  {
    name: "Managed pod",
    text: "A full pod with our PM and QA layer.",
    commit: "A pod scoped to the work",
    keep: "The outcome, while we own SLAs and reporting",
    href: "/employers",
  },
  {
    name: "GCC conversation",
    text: "We stand up and run your centre, then transfer it on plan.",
    commit: "A conversation about your centre",
    keep: "Full ownership of the centre after transfer",
    href: "/employers/gcc-build-out",
  },
];

/** Pain statements are authored plain-language framing; example work is taken from CAPABILITIES and DIGITAL_LINES. */
export const HOME_INDUSTRIES = [
  {
    name: "Technology",
    pain: "Stacks change faster than hiring cycles, and a profile that reads well still needs a real technical screen.",
    examples: "Software engineers, data scientists, cloud architects, product managers",
    href: "/industries/technology",
  },
  {
    name: "GCC and captive centres",
    pain: "A new centre depends on its first leaders. Location, anchor hires and the ramp plan have to land in order.",
    examples: "Leadership and anchor hires, team build-outs across Hyderabad, Bangalore, Pune, Noida and Chennai",
    href: "/industries/gcc-captive-centres",
  },
  {
    name: "Healthcare and life sciences",
    pain: "Clinical work needs licensed, credentialed people, and safety and accuracy leave no room for guesswork.",
    examples: "Physicians, NPs and PAs, medical coders, clinical reviewers",
    href: "/industries/healthcare-life-sciences",
  },
  {
    name: "AI data and localization",
    pain: "Models and products are only as good as the data and language behind them, in every market they reach.",
    examples: "Data labelling, prompt and response evaluation, localization QA, policy and content moderation",
    href: "/industries/ai-data-localization",
  },
];

export const PIPELINE = ["Source", "Vet", "Deploy", "Manage"] as const;
