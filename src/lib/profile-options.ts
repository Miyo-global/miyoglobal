/**
 * Predefined choices for the candidate profile, modelled on the big Indian job
 * portals (Naukri, LinkedIn, Indeed): picklists where the answer is a fixed set,
 * typeahead suggestions (free text still allowed) where it is not.
 * Shared by the client form and the server validation.
 */

/** national = digits after the country code; India mobiles start 6-9. */
export type Country = {
  iso: string;
  name: string;
  dial: string;
  min: number;
  max: number;
  pattern?: RegExp;
};

const POPULAR: Country[] = [
  { iso: "IN", name: "India", dial: "91", min: 10, max: 10, pattern: /^[6-9]/ },
  { iso: "AE", name: "United Arab Emirates", dial: "971", min: 8, max: 9 },
  { iso: "SA", name: "Saudi Arabia", dial: "966", min: 9, max: 9 },
  { iso: "QA", name: "Qatar", dial: "974", min: 8, max: 8 },
  { iso: "KW", name: "Kuwait", dial: "965", min: 8, max: 8 },
  { iso: "OM", name: "Oman", dial: "968", min: 8, max: 8 },
  { iso: "BH", name: "Bahrain", dial: "973", min: 8, max: 8 },
  { iso: "US", name: "United States", dial: "1", min: 10, max: 10 },
  { iso: "GB", name: "United Kingdom", dial: "44", min: 10, max: 10 },
  { iso: "CA", name: "Canada", dial: "1", min: 10, max: 10 },
  { iso: "SG", name: "Singapore", dial: "65", min: 8, max: 8 },
  { iso: "AU", name: "Australia", dial: "61", min: 9, max: 9 },
];

const OTHERS: Country[] = [
  { iso: "AT", name: "Austria", dial: "43", min: 7, max: 13 },
  { iso: "BD", name: "Bangladesh", dial: "880", min: 10, max: 10 },
  { iso: "BE", name: "Belgium", dial: "32", min: 8, max: 9 },
  { iso: "CN", name: "China", dial: "86", min: 11, max: 11 },
  { iso: "DK", name: "Denmark", dial: "45", min: 8, max: 8 },
  { iso: "EG", name: "Egypt", dial: "20", min: 10, max: 10 },
  { iso: "FI", name: "Finland", dial: "358", min: 5, max: 12 },
  { iso: "FR", name: "France", dial: "33", min: 9, max: 9 },
  { iso: "DE", name: "Germany", dial: "49", min: 7, max: 12 },
  { iso: "HK", name: "Hong Kong", dial: "852", min: 8, max: 8 },
  { iso: "ID", name: "Indonesia", dial: "62", min: 9, max: 12 },
  { iso: "IE", name: "Ireland", dial: "353", min: 7, max: 9 },
  { iso: "IT", name: "Italy", dial: "39", min: 6, max: 11 },
  { iso: "JP", name: "Japan", dial: "81", min: 9, max: 10 },
  { iso: "KE", name: "Kenya", dial: "254", min: 9, max: 9 },
  { iso: "MY", name: "Malaysia", dial: "60", min: 9, max: 10 },
  { iso: "NP", name: "Nepal", dial: "977", min: 8, max: 10 },
  { iso: "NL", name: "Netherlands", dial: "31", min: 9, max: 9 },
  { iso: "NZ", name: "New Zealand", dial: "64", min: 8, max: 10 },
  { iso: "NG", name: "Nigeria", dial: "234", min: 10, max: 10 },
  { iso: "NO", name: "Norway", dial: "47", min: 8, max: 8 },
  { iso: "PK", name: "Pakistan", dial: "92", min: 10, max: 10 },
  { iso: "PH", name: "Philippines", dial: "63", min: 10, max: 10 },
  { iso: "PL", name: "Poland", dial: "48", min: 9, max: 9 },
  { iso: "ZA", name: "South Africa", dial: "27", min: 9, max: 9 },
  { iso: "ES", name: "Spain", dial: "34", min: 9, max: 9 },
  { iso: "LK", name: "Sri Lanka", dial: "94", min: 9, max: 9 },
  { iso: "SE", name: "Sweden", dial: "46", min: 7, max: 10 },
  { iso: "CH", name: "Switzerland", dial: "41", min: 9, max: 9 },
  { iso: "TH", name: "Thailand", dial: "66", min: 9, max: 9 },
  { iso: "VN", name: "Vietnam", dial: "84", min: 9, max: 10 },
];

export const COUNTRIES = { popular: POPULAR, others: OTHERS };
const ALL = [...POPULAR, ...OTHERS];
export const DEFAULT_COUNTRY = "IN";
export const countryByIso = (iso: string) => ALL.find((c) => c.iso === iso);

/** National digits as typed: drop spaces, dashes, brackets and one trunk "0". */
export const nationalDigits = (s: string) =>
  s.replace(/[\s\-().]/g, "").replace(/^0/, "");

/** Returns an error message, or null when the number fits the country. */
export function phoneError(iso: string, national: string): string | null {
  const c = countryByIso(iso);
  if (!c) return "Choose a country code.";
  const d = nationalDigits(national);
  if (!d) return "Enter your mobile number.";
  if (!/^\d+$/.test(d)) return "Use digits only.";
  if (d.length < c.min || d.length > c.max)
    return c.min === c.max
      ? `${c.name} numbers have ${c.min} digits after +${c.dial}.`
      : `${c.name} numbers have ${c.min} to ${c.max} digits after +${c.dial}.`;
  if (c.pattern && !c.pattern.test(d))
    return "Indian mobile numbers start with 6, 7, 8 or 9.";
  return null;
}

/** Stored form: "+91 9876543210". */
export const formatPhone = (iso: string, national: string) =>
  `+${countryByIso(iso)!.dial} ${nationalDigits(national)}`;

/** Splits a stored phone back into country and national digits (old free-text values fall back to India). */
export function parsePhone(stored: string | null): {
  iso: string;
  national: string;
} {
  if (!stored) return { iso: DEFAULT_COUNTRY, national: "" };
  const m = stored.trim().match(/^\+(\d{1,4})\s*([\d\s-]+)$/);
  if (m) {
    const c = ALL.find((x) => x.dial === m[1]);
    if (c) return { iso: c.iso, national: m[2].replace(/\D/g, "") };
  }
  const digits = stored.replace(/\D/g, "");
  return {
    iso: DEFAULT_COUNTRY,
    national:
      digits.length === 12 && digits.startsWith("91")
        ? digits.slice(2)
        : digits,
  };
}

/* ---------- experience, notice, salary ---------- */

export const EXPERIENCE_YEARS = Array.from({ length: 31 }, (_, i) => i); // 0..30, 31 = "30+"
export const EXPERIENCE_MONTHS = Array.from({ length: 12 }, (_, i) => i);
export const toExperience = (years: number, months: number) =>
  Math.round((years + months / 12) * 100) / 100;
export function fromExperience(
  v: number | null,
): { years: number; months: number } | null {
  if (v == null) return null;
  let years = Math.floor(v + 1e-6);
  let months = Math.round((v - years) * 12);
  if (months === 12) {
    years += 1;
    months = 0;
  }
  return { years: Math.min(years, 31), months };
}

export const NOTICE_PERIODS: [number, string][] = [
  [0, "Immediate joiner"],
  [15, "15 days or less"],
  [30, "1 month"],
  [45, "45 days"],
  [60, "2 months"],
  [90, "3 months"],
  [120, "More than 3 months"],
];

export const SALARY_BANDS = [
  "Below 3 LPA",
  "3 to 5 LPA",
  "5 to 8 LPA",
  "8 to 12 LPA",
  "12 to 18 LPA",
  "18 to 25 LPA",
  "25 to 35 LPA",
  "35 to 50 LPA",
  "50 to 75 LPA",
  "75 LPA to 1 Cr",
  "Above 1 Cr",
  "Prefer to discuss",
];

/* ---------- education ---------- */

export const QUALIFICATIONS = [
  "Ph.D / Doctorate",
  "M.E. / M.Tech",
  "MBA / PGDM",
  "MCA",
  "M.Sc",
  "M.Com",
  "M.A.",
  "Other Post Graduate",
  "B.E. / B.Tech",
  "BCA",
  "B.Sc",
  "B.Com",
  "BBA / BMS",
  "B.A.",
  "Other Graduate",
  "CA / CS / CMA",
  "Diploma",
  "12th / Intermediate",
  "10th",
];

const thisYear = () => new Date().getFullYear();
export const GRADUATION_MIN = 1970;
export const graduationMax = () => thisYear() + 5;
export const graduationYears = () =>
  Array.from(
    { length: graduationMax() - GRADUATION_MIN + 1 },
    (_, i) => graduationMax() - i,
  );

export const UNIVERSITIES = [
  "Acharya Nagarjuna University",
  "Aligarh Muslim University",
  "Amity University",
  "Amrita Vishwa Vidyapeetham",
  "Andhra University",
  "Anna University",
  "APJ Abdul Kalam Technological University (KTU)",
  "Banaras Hindu University",
  "Bangalore University",
  "BITS Pilani",
  "Christ University",
  "Dr. A.P.J. Abdul Kalam Technical University (AKTU)",
  "GITAM University",
  "Gujarat Technological University",
  "IIIT Hyderabad",
  "IIM Ahmedabad",
  "IIM Bangalore",
  "IIM Calcutta",
  "IIT Bombay",
  "IIT Delhi",
  "IIT Guwahati",
  "IIT Hyderabad",
  "IIT Kanpur",
  "IIT Kharagpur",
  "IIT Madras",
  "IIT Roorkee",
  "Indira Gandhi National Open University (IGNOU)",
  "Jadavpur University",
  "Jamia Millia Islamia",
  "Jawaharlal Nehru University",
  "JNTU Anantapur",
  "JNTU Hyderabad",
  "JNTU Kakinada",
  "Kakatiya University",
  "KIIT University",
  "KL University",
  "Lovely Professional University",
  "Manipal Academy of Higher Education",
  "NIT Calicut",
  "NIT Surathkal",
  "NIT Tiruchirappalli",
  "NIT Warangal",
  "Osmania University",
  "Panjab University",
  "Rajiv Gandhi Proudyogiki Vishwavidyalaya (RGPV)",
  "Savitribai Phule Pune University",
  "Shivaji University",
  "Sri Venkateswara University",
  "SRM Institute of Science and Technology",
  "Symbiosis International University",
  "University of Calcutta",
  "University of Delhi",
  "University of Hyderabad",
  "University of Madras",
  "University of Mumbai",
  "Visvesvaraya Technological University (VTU)",
  "VIT Vellore",
];

/* ---------- location, role, skills ---------- */

export const CITIES = [
  "Hyderabad",
  "Bengaluru",
  "Chennai",
  "Mumbai",
  "Pune",
  "Delhi",
  "Gurugram",
  "Noida",
  "Kolkata",
  "Ahmedabad",
  "Kochi",
  "Coimbatore",
  "Visakhapatnam",
  "Vijayawada",
  "Guntur",
  "Tirupati",
  "Warangal",
  "Jaipur",
  "Chandigarh",
  "Indore",
  "Nagpur",
  "Lucknow",
  "Bhubaneswar",
  "Thiruvananthapuram",
  "Mysuru",
  "Mangaluru",
  "Madurai",
  "Vadodara",
  "Surat",
  "Nashik",
  "Bhopal",
  "Patna",
  "Ranchi",
  "Dehradun",
  "Goa",
  "Dubai",
  "Abu Dhabi",
  "Sharjah",
  "Ras Al Khaimah",
  "Riyadh",
  "Jeddah",
  "Dammam",
  "Doha",
  "Kuwait City",
  "Muscat",
  "Manama",
  "Singapore",
  "Kuala Lumpur",
  "London",
  "Dublin",
  "Amsterdam",
  "Frankfurt",
  "Berlin",
  "New York",
  "Dallas",
  "Chicago",
  "San Francisco",
  "Toronto",
  "Sydney",
  "Melbourne",
];
export const PREFERRED_EXTRA = [
  "Remote",
  "Anywhere in India",
  "Open to relocate abroad",
];

export const DESIGNATIONS = [
  "Oracle HCM Consultant",
  "Oracle Fusion Financials Consultant",
  "Oracle SCM Consultant",
  "Oracle EBS Consultant",
  "Oracle Technical Consultant",
  "Oracle Cloud Architect",
  "Workday HCM Consultant",
  "Workday Integrations Consultant",
  "Workday Financials Consultant",
  "Workday Reporting Analyst",
  "SAP SuccessFactors Consultant",
  "SAP FICO Consultant",
  "Software Engineer",
  "Senior Software Engineer",
  "Java Developer",
  "Python Developer",
  ".NET Developer",
  "Full Stack Developer",
  "Frontend Developer",
  "React Developer",
  "Node.js Developer",
  "DevOps Engineer",
  "Cloud Engineer",
  "Data Engineer",
  "Data Analyst",
  "Data Scientist",
  "Machine Learning Engineer",
  "QA Engineer",
  "Automation Test Engineer",
  "Business Analyst",
  "Project Manager",
  "Program Manager",
  "Scrum Master",
  "Product Manager",
  "Technical Lead",
  "Solutions Architect",
  "Salesforce Developer",
  "ServiceNow Developer",
  "UI/UX Designer",
  "Support Engineer",
  "Network Engineer",
  "System Administrator",
  "Cyber Security Analyst",
  "HR Executive",
  "Recruiter",
  "Talent Acquisition Specialist",
  "Trust and Safety Analyst",
  "Content Moderator",
  "Data Annotator",
  "Localization Specialist",
  "Trainee / Fresher",
];

export const SKILLS = [
  "Oracle HCM Cloud",
  "Oracle Fusion Financials",
  "Oracle SCM Cloud",
  "Oracle EBS",
  "Oracle Integration Cloud (OIC)",
  "BI Publisher",
  "OTBI",
  "HCM Data Loader (HDL)",
  "Fast Formulas",
  "PL/SQL",
  "SQL",
  "Workday HCM",
  "Workday Studio",
  "Workday EIB",
  "Workday Reporting",
  "Workday Integrations",
  "Workday Financials",
  "SAP SuccessFactors",
  "SAP FICO",
  "SAP ABAP",
  "Java",
  "Spring Boot",
  "Python",
  "JavaScript",
  "TypeScript",
  "React",
  "Angular",
  "Node.js",
  "Next.js",
  ".NET",
  "C#",
  "Go",
  "AWS",
  "Azure",
  "Google Cloud",
  "Docker",
  "Kubernetes",
  "Terraform",
  "Jenkins",
  "Git",
  "Linux",
  "Microservices",
  "REST APIs",
  "Kafka",
  "PostgreSQL",
  "MySQL",
  "MongoDB",
  "Snowflake",
  "Power BI",
  "Tableau",
  "Excel",
  "Machine Learning",
  "Data Analysis",
  "Selenium",
  "Cypress",
  "Playwright",
  "Manual Testing",
  "Agile",
  "Scrum",
  "JIRA",
  "Salesforce",
  "ServiceNow",
  "Business Analysis",
  "Project Management",
  "Recruitment",
  "Content Moderation",
  "Data Annotation",
  "Translation",
  "Localization",
  "Customer Support",
];

export const MAX_SKILLS = 30;
export const MAX_PREFERRED = 5;
