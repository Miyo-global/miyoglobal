/**
 * Read-only sample people for the public deck, and the portrait each seeded candidate uses.
 * Everyone here is fictional and the portraits are AI-generated (public/samples/README.md).
 * Portraits are matched by `key`, never by position, and their file names carry no names.
 */
export type SamplePitch = {
  key: string
  portrait: string
  name: string
  title: string
  city: string
  years: number
  noticeDays: number
  skills: string[]
  quote: string
  published: boolean
}

export const SAMPLE_PEOPLE: SamplePitch[] = [
  {
    key: 'cand-ananya',
    portrait: '/samples/p01.jpg',
    name: 'Ananya R.',
    title: 'Senior React Developer',
    city: 'Hyderabad',
    years: 6,
    noticeDays: 30,
    skills: ['React', 'TypeScript', 'Next.js'],
    quote: 'I rebuilt our checkout and cut page load from four seconds to under two.',
    published: true,
  },
  {
    key: 'cand-mohammed',
    portrait: '/samples/p02.jpg',
    name: 'Mohammed A.',
    title: 'DevOps Engineer',
    city: 'Dubai',
    years: 7,
    noticeDays: 15,
    skills: ['Kubernetes', 'AWS', 'Terraform'],
    quote: 'I moved our deploys from weekly to forty times a day without a single outage.',
    published: true,
  },
  {
    key: 'cand-priya',
    portrait: '/samples/p03.jpg',
    name: 'Priya S.',
    title: 'Data Analyst',
    city: 'Hyderabad',
    years: 3,
    noticeDays: 0,
    skills: ['SQL', 'Power BI', 'Python'],
    quote: 'My forecast model cut stock-outs by a fifth across 60 stores.',
    published: true,
  },
  {
    key: 'cand-vikram',
    portrait: '/samples/p04.jpg',
    name: 'Vikram T.',
    title: 'Cloud Architect',
    city: 'Hyderabad',
    years: 11,
    noticeDays: 45,
    skills: ['AWS', 'Terraform', 'Kubernetes'],
    quote: 'I halved our cloud bill while doubling traffic.',
    published: true,
  },
  {
    key: 'cand-deepika',
    portrait: '/samples/p05.jpg',
    name: 'Deepika N.',
    title: 'Product Designer',
    city: 'Bengaluru',
    years: 5,
    noticeDays: 30,
    skills: ['Figma', 'User Research'],
    quote: 'I sat with 30 kirana owners before drawing a single screen.',
    published: true,
  },
  {
    key: 'cand-rohan',
    portrait: '/samples/p06.jpg',
    name: 'Rohan K.',
    title: 'Backend Engineer (Go)',
    city: 'Pune',
    years: 4,
    noticeDays: 60,
    skills: ['Go', 'PostgreSQL', 'Docker'],
    quote: "I rewrote our payments ledger in Go and it hasn't dropped a transaction since.",
    published: true,
  },
  {
    key: 'cand-aisha',
    portrait: '/samples/p07.jpg',
    name: 'Aisha S.',
    title: 'QA Automation Engineer',
    city: 'Abu Dhabi',
    years: 5,
    noticeDays: 30,
    skills: ['Playwright', 'Selenium', 'TypeScript'],
    quote: 'My Playwright suite catches regressions before the morning stand-up.',
    published: true,
  },
  {
    key: 'cand-karthik',
    portrait: '/samples/p08.jpg',
    name: 'Karthik S.',
    title: 'Full-stack Developer',
    city: 'Chennai',
    years: 2,
    noticeDays: 15,
    skills: ['React', 'Node.js', 'Go'],
    quote: 'I built and shipped a clinic booking app on my own in my final year.',
    published: true,
  },
  {
    key: 'cand-meera',
    portrait: '/samples/p09.jpg',
    name: 'Meera J.',
    title: 'Clinical Data Coordinator',
    city: 'Noida',
    years: 4,
    noticeDays: 30,
    skills: ['Clinical Data Management', 'SQL'],
    quote: 'I closed a 400-patient trial database with zero open queries at lock.',
    published: true,
  },
  {
    key: 'cand-imran',
    portrait: '/samples/p10.jpg',
    name: 'Imran S.',
    title: 'Logistics Operations Supervisor',
    city: 'Sharjah',
    years: 8,
    noticeDays: 30,
    skills: ['Warehouse Operations', 'SAP EWM'],
    quote: 'I run a 120-person night shift at a Jebel Ali warehouse with 99.2% pick accuracy.',
    published: true,
  },
  {
    key: 'cand-lakshmi',
    portrait: '/samples/p11.jpg',
    name: 'Lakshmi V.',
    title: 'Localization Project Manager',
    city: 'Chennai',
    years: 6,
    noticeDays: 30,
    skills: ['Project Management', 'Tamil–English Translation'],
    quote: "I've delivered Tamil and Telugu releases for three OTT platforms on schedule.",
    published: true,
  },
  {
    key: 'cand-harini',
    portrait: '/samples/p12.jpg',
    name: 'Harini K.',
    title: 'Frontend Engineer',
    city: 'Bengaluru',
    years: 4,
    noticeDays: 30,
    skills: ['React', 'TypeScript'],
    quote: 'I made our dashboard usable with a keyboard and a screen reader.',
    published: true,
  },
  {
    key: 'cand-arnav',
    portrait: '/samples/p13.jpg',
    name: 'Arnav B.',
    title: 'Senior Frontend Engineer',
    city: 'Gurugram',
    years: 8,
    noticeDays: 90,
    skills: ['React', 'TypeScript', 'Next.js'],
    quote: 'I lead frontend for a product used by two million people a month.',
    published: true,
  },
  {
    key: 'cand-zoya',
    portrait: '/samples/p14.jpg',
    name: 'Zoya M.',
    title: 'React Native Developer',
    city: 'Mumbai',
    years: 5,
    noticeDays: 30,
    skills: ['React', 'TypeScript'],
    quote: 'I shipped one React Native codebase to Android and iOS for a 300,000-user app.',
    published: true,
  },
  {
    key: 'cand-joseph',
    portrait: '/samples/p15.jpg',
    name: 'Joseph M.',
    title: 'Warehouse Shift Lead',
    city: 'Dubai',
    years: 6,
    noticeDays: 30,
    skills: ['Warehouse Operations'],
    quote: 'I cut loading-bay turnaround from 50 minutes to 32.',
    published: true,
  },
  {
    key: 'cand-faisal',
    portrait: '/samples/p16.jpg',
    name: 'Faisal Q.',
    title: 'Fleet Coordinator',
    city: 'Sharjah',
    years: 5,
    noticeDays: 15,
    skills: ['Warehouse Operations', 'SAP EWM'],
    quote: 'I schedule 85 trucks a day across Sharjah and Dubai.',
    published: true,
  },
  {
    key: 'cand-ravi',
    portrait: '/samples/p17.jpg',
    name: 'Ravi P.',
    title: 'Logistics Supervisor',
    city: 'Kochi',
    years: 9,
    noticeDays: 60,
    skills: ['Warehouse Operations'],
    quote: 'Nine years running warehouses in Kerala; ready to move to the UAE.',
    published: true,
  },
  {
    key: 'cand-neha',
    portrait: '/samples/p18.jpg',
    name: 'Neha G.',
    title: 'Data Engineer',
    city: 'Bengaluru',
    years: 5,
    noticeDays: 30,
    skills: ['Python', 'SQL', 'AWS'],
    quote: 'I moved our nightly batch jobs to streaming and cut report lag from a day to ten minutes.',
    published: false,
  },
]

/** The public deck: published sample people only. */
export const SAMPLE_DECK = SAMPLE_PEOPLE.filter((p) => p.published)

export const portraitFor = (seedKey: string) => SAMPLE_PEOPLE.find((p) => p.key === seedKey)?.portrait ?? null

/** Seeded reels live under their own prefix so they can never collide with a person's uploads. */
export const fixtureMediaKey = (seedKey: string, ext: 'mp4' | 'jpg') => {
  const p = portraitFor(seedKey)
  return p ? `fixtures/${p.replace('/samples/', '').replace('.jpg', '')}.${ext}` : null
}

export const noticeLabel = (days: number) => (days === 0 ? 'Available now' : `${days} days\u2019 notice`)

/** Ends a sentence once, even when it closes with an initial such as "Ananya R." */
export const stop = (s: string) => (s.endsWith('.') ? s : `${s}.`)
