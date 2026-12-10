// Skills, plans, companies and roles (SEED_DATA §1, §3, §4).

export const SKILLS: { name: string; category: string; hasExam?: boolean }[] = [
  { name: 'React', category: 'Frontend', hasExam: true },
  { name: 'TypeScript', category: 'Languages', hasExam: true },
  { name: 'Next.js', category: 'Frontend' },
  { name: 'Node.js', category: 'Backend', hasExam: true },
  { name: 'Go', category: 'Languages', hasExam: true },
  { name: 'SQL', category: 'Data', hasExam: true },
  { name: 'Python', category: 'Languages', hasExam: true },
  { name: 'AWS', category: 'Cloud', hasExam: true },
  { name: 'Kubernetes', category: 'Cloud', hasExam: true },
  { name: 'Terraform', category: 'Cloud' },
  { name: 'Docker', category: 'Cloud' },
  { name: 'PostgreSQL', category: 'Data' },
  { name: 'Power BI', category: 'Data' },
  { name: 'Figma', category: 'Design' },
  { name: 'User Research', category: 'Design' },
  { name: 'Playwright', category: 'Testing' },
  { name: 'Selenium', category: 'Testing' },
  { name: 'Clinical Data Management', category: 'Healthcare' },
  { name: 'Warehouse Operations', category: 'Operations' },
  { name: 'SAP EWM', category: 'Operations' },
  { name: 'Project Management', category: 'Management' },
  { name: 'Tamil–English Translation', category: 'Language' },
  { name: 'Java', category: 'Languages' },
  { name: 'Kotlin', category: 'Mobile' },
  { name: 'Swift', category: 'Mobile' },
  { name: 'React Native', category: 'Mobile' },
  { name: 'Spark', category: 'Data' },
  { name: 'Excel', category: 'Data' },
  { name: 'Customer Support', category: 'Operations' },
  { name: 'Hindi–English Translation', category: 'Language' },
]

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

export const PLANS = [
  { code: 'FREE', name: 'Free Trial', inr: 0, aed: 0, unlocks: 5, roles: 1, seats: 1, features: {} },
  {
    code: 'GROWTH',
    name: 'Growth',
    inr: 1250000,
    aed: 54900,
    unlocks: 50,
    roles: 3,
    seats: 2,
    features: { asyncQuestions: true, shareLinks: true, analytics: true },
  },
  {
    code: 'TEAM',
    name: 'Team',
    inr: 4200000,
    aed: 184900,
    unlocks: 250,
    roles: 10,
    seats: 5,
    features: { asyncQuestions: true, shareLinks: true, analytics: true, atsSync: true },
  },
  {
    code: 'ENTERPRISE',
    name: 'Enterprise',
    inr: 0,
    aed: 0,
    unlocks: -1,
    roles: -1,
    seats: -1,
    features: { asyncQuestions: true, shareLinks: true, analytics: true, atsSync: true, sso: true },
  },
]

export type SeedCompany = {
  key: 'NS' | 'KF' | 'AN' | 'HH'
  displayName: string
  legalName: string
  country: 'IN' | 'AE'
  city: string
  entityType: string
  domain: string
  plan: string
  currency: 'INR' | 'AED'
  status: string
  tier: string
  score: number
  size: string
  about: string
  website: string
  billingAddress: string
  taxId: string | null
  inputs: Record<string, string>
  checks: { kind: string; result: string; points: number; detail: Record<string, unknown> }[]
  caseStatus: string
  flags: string[]
  decidedBy?: string
}

export const COMPANIES: SeedCompany[] = [
  {
    key: 'NS',
    displayName: 'Northbridge Systems',
    legalName: 'Northbridge Systems Private Limited',
    country: 'IN',
    city: 'Hyderabad',
    entityType: 'PRIVATE_LTD',
    domain: 'northbridgesystems.example',
    plan: 'GROWTH',
    currency: 'INR',
    status: 'VERIFIED',
    tier: 'TRUSTED',
    score: 80,
    size: '201-1000',
    about: 'Merchant payments software for 12,000 Indian retailers. Engineering teams in Hyderabad and Pune.',
    website: 'https://northbridgesystems.example',
    billingAddress: 'Plot 14, Hitec City Phase 2, Hyderabad 500081',
    taxId: '36AABCN4821K1Z7',
    inputs: {
      gstin: '36AABCN4821K1Z7',
      cin: 'U72900TG2016PTC110482',
      pan: 'AABCN4821K',
      linkedinUrl: 'linkedin.com/company/northbridge-systems-demo',
    },
    checks: [
      { kind: 'EMAIL_DOMAIN', result: 'PASS', points: 0, detail: { domain: 'northbridgesystems.example' } },
      { kind: 'DNS', result: 'PASS', points: 10, detail: { registered: 'registered 2016' } },
      {
        kind: 'GSTIN',
        result: 'PASS',
        points: 25,
        detail: { status: 'ACTIVE', legalName: 'NORTHBRIDGE SYSTEMS PRIVATE LIMITED', state: 'Telangana' },
      },
      {
        kind: 'MCA',
        result: 'PASS',
        points: 25,
        detail: { status: 'ACTIVE', name: 'Northbridge Systems Private Limited', incorporated: '2016-04-11' },
      },
      { kind: 'PAN', result: 'PASS', points: 10, detail: { matches: true } },
      { kind: 'LINKEDIN', result: 'PASS', points: 10, detail: { employees: 180 } },
    ],
    caseStatus: 'APPROVED',
    flags: [],
    decidedBy: 'admin-divya',
  },
  {
    key: 'KF',
    displayName: 'Kesari Fintech',
    legalName: 'Kesari Fintech Private Limited',
    country: 'IN',
    city: 'Bengaluru',
    entityType: 'STARTUP_DPIIT',
    domain: 'kesarifintech.example',
    plan: 'FREE',
    currency: 'INR',
    status: 'VERIFIED',
    tier: 'VERIFIED',
    score: 70,
    size: '11-50',
    about: 'Working-capital loans for small exporters. 40 people, mostly engineers, in Bengaluru.',
    website: 'https://kesarifintech.example',
    billingAddress: '3rd Floor, 80 Feet Road, Koramangala, Bengaluru 560034',
    taxId: '29AAFCK7315M1ZQ',
    inputs: { gstin: '29AAFCK7315M1ZQ', cin: 'U66190KA2021PTC149873', dpiitNumber: 'DIPP84213' },
    checks: [
      { kind: 'EMAIL_DOMAIN', result: 'PASS', points: 0, detail: { domain: 'kesarifintech.example' } },
      { kind: 'DNS', result: 'PASS', points: 10, detail: { registered: 'registered 2016' } },
      {
        kind: 'GSTIN',
        result: 'PASS',
        points: 25,
        detail: { status: 'ACTIVE', legalName: 'KESARI FINTECH PRIVATE LIMITED', state: 'Karnataka' },
      },
      { kind: 'MCA', result: 'PASS', points: 25, detail: { status: 'ACTIVE', incorporated: '2021-08-02' } },
      { kind: 'DPIIT', result: 'PASS', points: 10, detail: { validTo: '2031-08-01' } },
    ],
    caseStatus: 'APPROVED',
    flags: [],
    decidedBy: 'admin-divya',
  },
  {
    key: 'AN',
    displayName: 'Al Noor Logistics',
    legalName: 'Al Noor Logistics LLC',
    country: 'AE',
    city: 'Dubai',
    entityType: 'UAE_MAINLAND',
    domain: 'alnoorlogistics.example',
    plan: 'TEAM',
    currency: 'AED',
    status: 'VERIFIED',
    tier: 'VERIFIED',
    score: 70,
    size: '1000+',
    about: 'Contract logistics and warehousing across Jebel Ali and Sharjah. 1,400 staff.',
    website: 'https://alnoorlogistics.example',
    billingAddress: 'Warehouse 22, Jebel Ali Free Zone South, Dubai',
    taxId: '100234567800003',
    inputs: { tradeLicenceNumber: 'DED-1048213', licenceAuthority: 'Dubai DET', duns: '565118904' },
    checks: [
      { kind: 'EMAIL_DOMAIN', result: 'PASS', points: 0, detail: { domain: 'alnoorlogistics.example' } },
      { kind: 'DNS', result: 'PASS', points: 10, detail: { registered: 'registered 2016' } },
      {
        kind: 'TRADE_LICENCE',
        result: 'PASS',
        points: 35,
        detail: { status: 'ACTIVE', name: 'Al Noor Logistics LLC', expiresOn: '2027-06-30' },
      },
      { kind: 'DUNS', result: 'PASS', points: 25, detail: { name: 'Al Noor Logistics LLC', city: 'Dubai' } },
    ],
    caseStatus: 'APPROVED',
    flags: [],
    decidedBy: 'admin-yusuf',
  },
  {
    key: 'HH',
    displayName: 'Halvorsen Health Technologies India',
    legalName: 'Halvorsen Health Technologies India Pvt Ltd',
    country: 'IN',
    city: 'Pune',
    entityType: 'MNC_SUBSIDIARY',
    domain: 'halvorsen-india.example',
    plan: 'FREE',
    currency: 'INR',
    status: 'MANUAL_REVIEW',
    tier: 'NONE',
    score: 50,
    size: '201-1000',
    about: 'Indian arm of a Norwegian medical devices group. Clinical operations and software in Pune.',
    website: 'https://halvorsen-india.example',
    billingAddress: 'Tower B, Magarpatta City, Pune 411013',
    taxId: '27AADCH2290P1Z2',
    inputs: {
      gstin: '27AADCH2290P1Z2',
      cin: 'U33100PN2012FTC143377',
      parentCompanyName: 'Halvorsen Medical AS',
      parentDuns: '731245690',
    },
    checks: [
      { kind: 'EMAIL_DOMAIN', result: 'PASS', points: 0, detail: { domain: 'halvorsen-india.example' } },
      { kind: 'DNS', result: 'PASS', points: 10, detail: { registered: 'registered 2016' } },
      {
        kind: 'GSTIN',
        result: 'FAIL',
        points: 0,
        detail: {
          status: 'ACTIVE',
          legalName: 'HALVORSEN MEDICAL TECHNOLOGIES INDIA PRIVATE LIMITED',
          state: 'Maharashtra',
          note: "Name doesn't match",
        },
      },
      {
        kind: 'MCA',
        result: 'PASS',
        points: 25,
        detail: {
          status: 'ACTIVE',
          name: 'Halvorsen Medical Technologies India Private Limited',
          foreignSubsidiary: true,
        },
      },
      {
        kind: 'MNC_PARENT',
        result: 'PASS',
        points: 15,
        detail: { parent: 'Halvorsen Medical AS', city: 'Oslo' },
      },
    ],
    caseStatus: 'MANUAL_REVIEW',
    flags: ['NAME_MISMATCH'],
  },
]

export type SeedRole = {
  ref: string
  company: 'NS' | 'KF' | 'AN' | 'HH'
  title: string
  family: string
  seniority: string
  city: string
  country: 'IN' | 'AE'
  mode: 'ONSITE' | 'HYBRID' | 'REMOTE'
  pay: [number, number]
  currency: 'INR' | 'AED'
  period: 'YEAR' | 'MONTH'
  req: [string, number][]
  nice: string[]
  notice: number
  status: 'OPEN' | 'DRAFT'
  hm: string
  summary: string
  resp: string[]
  must: string[]
  niceText: string[]
  async?: string[]
}

export const ROLES: SeedRole[] = [
  {
    ref: 'MG-0101',
    company: 'NS',
    title: 'Senior React Developer',
    family: 'ENGINEERING',
    seniority: 'SENIOR',
    city: 'Hyderabad',
    country: 'IN',
    mode: 'HYBRID',
    pay: [24, 32],
    currency: 'INR',
    period: 'YEAR',
    req: [
      ['React', 4],
      ['TypeScript', 4],
    ],
    nice: ['Next.js', 'Node.js'],
    notice: 60,
    status: 'OPEN',
    hm: 'rec-arjun',
    summary:
      'Build the merchant dashboard that 12,000 retailers use to see payments and payouts. You will own performance and accessibility across the web app.',
    resp: [
      'Ship features on the merchant dashboard end to end',
      'Keep page load under two seconds on mid-range phones',
      'Review pull requests and mentor two engineers',
      'Work with design on the shared component library',
    ],
    must: [
      '5+ years building React apps in production',
      'Strong TypeScript',
      'Has improved a real performance metric',
      'Writes tests without being asked',
    ],
    niceText: ['Next.js app router experience', 'Some Node.js on the backend'],
    async: [
      'Walk us through a performance problem you fixed in React. What did you measure?',
      'How do you decide what goes into a shared component library?',
    ],
  },
  {
    ref: 'MG-0102',
    company: 'NS',
    title: 'Cloud Architect',
    family: 'DEVOPS',
    seniority: 'LEAD',
    city: 'Hyderabad',
    country: 'IN',
    mode: 'HYBRID',
    pay: [40, 55],
    currency: 'INR',
    period: 'YEAR',
    req: [
      ['AWS', 4],
      ['Terraform', 4],
    ],
    nice: ['Kubernetes'],
    notice: 60,
    status: 'OPEN',
    hm: 'rec-arjun',
    summary:
      'Own the AWS platform behind our payments products. Lower cost, raise reliability, and make the platform easy for six product teams.',
    resp: [
      'Set the AWS architecture and review new services',
      'Cut cloud cost per transaction',
      'Run disaster recovery tests twice a year',
      'Lead a platform team of four',
    ],
    must: [
      '8+ years in infrastructure, 4+ on AWS',
      'Terraform for everything you build',
      'Has led a cost reduction with numbers',
      'Comfortable presenting to leadership',
    ],
    niceText: ['Kubernetes in production', 'PCI DSS experience'],
  },
  {
    ref: 'MG-0103',
    company: 'NS',
    title: 'Data Analyst',
    family: 'DATA',
    seniority: 'MID',
    city: 'Hyderabad',
    country: 'IN',
    mode: 'ONSITE',
    pay: [9, 13],
    currency: 'INR',
    period: 'YEAR',
    req: [
      ['SQL', 3],
      ['Power BI', 3],
    ],
    nice: ['Python'],
    notice: 30,
    status: 'OPEN',
    hm: 'rec-kavya',
    summary:
      'Turn merchant payment data into weekly reports the sales and risk teams act on. Onsite in Hitec City.',
    resp: [
      'Build and maintain Power BI dashboards',
      'Answer ad hoc questions from sales and risk',
      'Document every metric definition',
      'Check data quality each morning',
    ],
    must: [
      '2+ years of SQL in a business setting',
      'Power BI dashboards in daily use',
      'Explains numbers in plain words',
      'Careful with definitions',
    ],
    niceText: ['Python with pandas', 'Payments or retail data'],
  },
  {
    ref: 'MG-0104',
    company: 'KF',
    title: 'Full-stack Engineer (React + Go)',
    family: 'ENGINEERING',
    seniority: 'MID',
    city: 'Bengaluru',
    country: 'IN',
    mode: 'HYBRID',
    pay: [18, 28],
    currency: 'INR',
    period: 'YEAR',
    req: [['React', 3]],
    nice: ['Go', 'PostgreSQL'],
    notice: 60,
    status: 'OPEN',
    hm: 'rec-sneha',
    summary:
      'Build the loan application and repayment flows for exporters. Small team, direct line to the founders.',
    resp: [
      'Build React screens for the loan application',
      'Write Go APIs behind them',
      'Own features from design to release',
      'Join the on-call rota once a month',
    ],
    must: [
      '2+ years shipping React',
      'Comfortable reading and writing backend code',
      'Cares about correctness with money',
      'Works well in a small team',
    ],
    niceText: ['Go in production', 'PostgreSQL'],
  },
  {
    ref: 'MG-0105',
    company: 'KF',
    title: 'Product Designer',
    family: 'DESIGN',
    seniority: 'MID',
    city: 'Bengaluru',
    country: 'IN',
    mode: 'HYBRID',
    pay: [16, 24],
    currency: 'INR',
    period: 'YEAR',
    req: [['Figma', 4]],
    nice: ['User Research'],
    notice: 45,
    status: 'DRAFT',
    hm: 'rec-sneha',
    summary:
      'Design the borrower experience for exporters who are new to digital lending. Research with real customers every month.',
    resp: [
      'Design the loan application and dashboard',
      'Run customer interviews and usability tests',
      'Keep the design system consistent',
      'Work daily with two engineers',
    ],
    must: [
      '3+ years in product design',
      'A portfolio with shipped work',
      'Has run user research',
      'Figma fluency',
    ],
    niceText: ['Fintech or B2B experience', 'Can write clear UI copy'],
  },
  {
    ref: 'MG-0106',
    company: 'AN',
    title: 'DevOps Engineer',
    family: 'DEVOPS',
    seniority: 'SENIOR',
    city: 'Dubai',
    country: 'AE',
    mode: 'ONSITE',
    pay: [18000, 25000],
    currency: 'AED',
    period: 'MONTH',
    req: [
      ['Kubernetes', 4],
      ['AWS', 3],
    ],
    nice: ['Terraform'],
    notice: 30,
    status: 'OPEN',
    hm: 'rec-omar',
    summary:
      'Run the platform behind our warehouse and fleet systems. Make releases safe and frequent for twelve developers.',
    resp: [
      'Operate our Kubernetes clusters on AWS',
      'Own CI/CD and release safety',
      'Set up monitoring and on-call',
      'Reduce cloud spend',
    ],
    must: [
      '5+ years in DevOps or SRE',
      'Kubernetes in production',
      'AWS networking and IAM',
      'Calm during incidents',
    ],
    niceText: ['Terraform', 'Logistics or warehouse systems'],
    async: [
      'Tell us about an outage you handled. What changed afterwards?',
      'How would you take a team from weekly releases to daily?',
    ],
  },
  {
    ref: 'MG-0107',
    company: 'AN',
    title: 'QA Automation Engineer',
    family: 'QA',
    seniority: 'MID',
    city: 'Dubai',
    country: 'AE',
    mode: 'HYBRID',
    pay: [12000, 16000],
    currency: 'AED',
    period: 'MONTH',
    req: [['Playwright', 3]],
    nice: ['Selenium', 'TypeScript'],
    notice: 30,
    status: 'OPEN',
    hm: 'rec-omar',
    summary:
      'Build the automated test suite for our warehouse and customer apps. You will be the first dedicated automation engineer.',
    resp: [
      'Build Playwright suites for web apps',
      'Set up tests in CI',
      'Work with developers on testability',
      'Report quality before each release',
    ],
    must: [
      '3+ years of test automation',
      'Playwright or Cypress',
      'Writes stable selectors',
      'Clear bug reports',
    ],
    niceText: ['Selenium', 'TypeScript'],
  },
  {
    ref: 'MG-0108',
    company: 'AN',
    title: 'Logistics Operations Supervisor',
    family: 'OPERATIONS',
    seniority: 'SENIOR',
    city: 'Dubai (Jebel Ali)',
    country: 'AE',
    mode: 'ONSITE',
    pay: [7000, 10000],
    currency: 'AED',
    period: 'MONTH',
    req: [['Warehouse Operations', 4]],
    nice: ['SAP EWM'],
    notice: 60,
    status: 'OPEN',
    hm: 'rec-omar',
    summary: 'Lead a night shift at our Jebel Ali warehouse. Keep pick accuracy high and the team safe.',
    resp: [
      'Supervise a shift of 80 to 120 people',
      'Track pick accuracy and dispatch times',
      'Run safety briefings',
      'Train team leaders',
    ],
    must: [
      '5+ years in warehouse operations',
      'Has supervised large shifts',
      'Strong on safety',
      'Valid UAE residence or ready to relocate',
    ],
    niceText: ['SAP EWM', 'Night-shift experience'],
  },
  {
    ref: 'MG-0109',
    company: 'HH',
    title: 'Clinical Data Coordinator',
    family: 'HEALTHCARE',
    seniority: 'MID',
    city: 'Pune',
    country: 'IN',
    mode: 'ONSITE',
    pay: [6, 9],
    currency: 'INR',
    period: 'YEAR',
    req: [['Clinical Data Management', 3]],
    nice: ['SQL'],
    notice: 45,
    status: 'DRAFT',
    hm: 'rec-rahul',
    summary: 'Manage trial data for our device studies in India. Work with sites and the Oslo data team.',
    resp: [
      'Clean and query trial data',
      'Work with sites to resolve queries',
      'Prepare data for lock',
      'Keep audit documents current',
    ],
    must: [
      '2+ years in clinical data management',
      'EDC experience',
      'Careful and organised',
      'Good written English',
    ],
    niceText: ['SQL listings', 'Medical device studies'],
  },
]
