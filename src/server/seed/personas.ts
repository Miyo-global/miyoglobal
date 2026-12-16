/** The only people the sample picker can sign in as, in display order. Everyone else in the seed is fixture-only. */
export type PersonaGroup = 'Candidates' | 'Companies' | 'MIYO desk'
export type Persona = {
  seedKey: string
  name: string
  group: PersonaGroup
  context: string
  scenario: string
}

export const PERSONAS: Persona[] = [
  {
    seedKey: 'cand-ananya',
    name: 'Ananya Rao',
    group: 'Candidates',
    context: 'Senior React Developer, Hyderabad',
    scenario: 'Published pitch, 1 match request waiting',
  },
  {
    seedKey: 'cand-mohammed',
    name: 'Mohammed Aslam',
    group: 'Candidates',
    context: 'DevOps Engineer, Dubai',
    scenario: 'UAE, offer stage with Al Noor',
  },
  {
    seedKey: 'cand-priya',
    name: 'Priya Sharma',
    group: 'Candidates',
    context: 'Data Analyst, Hyderabad',
    scenario: 'Chatting with Northbridge, can start now',
  },
  {
    seedKey: 'cand-aisha',
    name: 'Aisha Siddiqui',
    group: 'Candidates',
    context: 'QA Automation Engineer, Abu Dhabi',
    scenario: 'Interview score held for a human check',
  },
  {
    seedKey: 'cand-harini',
    name: 'Harini Krishnan',
    group: 'Candidates',
    context: 'Frontend Engineer, Bengaluru',
    scenario: 'Interested in a role, agreed to share details',
  },
  {
    seedKey: 'cand-neha',
    name: 'Neha Gupta',
    group: 'Candidates',
    context: 'Data Engineer, Bengaluru',
    scenario: 'Pitch waiting for MIYO review',
  },
  {
    seedKey: 'cand-sameer',
    name: 'Sameer Patel',
    group: 'Candidates',
    context: 'Ahmedabad',
    scenario: 'New account, start onboarding',
  },
  {
    seedKey: 'rec-kavya',
    name: 'Kavya Reddy',
    group: 'Companies',
    context: 'Head of Talent, Northbridge Systems',
    scenario: 'Owner with billing. Growth plan, Trusted',
  },
  {
    seedKey: 'rec-arjun',
    name: 'Arjun Mehta',
    group: 'Companies',
    context: 'Engineering Manager, Northbridge Systems',
    scenario: 'Hiring manager. Reviews and interviews, no billing',
  },
  {
    seedKey: 'rec-sneha',
    name: 'Sneha Iyer',
    group: 'Companies',
    context: 'Co-founder and CTO, Kesari Fintech',
    scenario: 'Free Trial, 1 unlock left',
  },
  {
    seedKey: 'rec-omar',
    name: 'Omar Al Mansoori',
    group: 'Companies',
    context: 'HR Director, Al Noor Logistics',
    scenario: 'Team plan in AED, Select shortlist ready',
  },
  {
    seedKey: 'rec-rahul',
    name: 'Rahul Deshpande',
    group: 'Companies',
    context: 'Talent Lead, Halvorsen Health',
    scenario: 'Verification in manual review',
  },
  {
    seedKey: 'rec-fatima',
    name: 'Fatima Khan',
    group: 'Companies',
    context: 'Founder, Dunecrest Technologies',
    scenario: 'New company, onboarding not done',
  },
  {
    seedKey: 'admin-divya',
    name: 'Divya Menon',
    group: 'MIYO desk',
    context: 'MIYO desk, Hyderabad',
    scenario: 'Reviews pitches and runs Select',
  },
  {
    seedKey: 'admin-yusuf',
    name: 'Yusuf Rahman',
    group: 'MIYO desk',
    context: 'MIYO desk, Ras Al Khaimah',
    scenario: 'Same desk access, runs the UAE shortlist',
  },
]

export const isPersona = (seedKey: string) => PERSONAS.some((p) => p.seedKey === seedKey)
