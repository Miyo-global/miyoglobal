// Checks for the apply form. The browser shows these messages under each field; /api/candidate runs the same rules.

export const MAX_CV_MB = 3;

const NAME = /^\p{L}[\p{L}\p{M} .'-]*$/u;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_CHARS = /^\+?[\d\s().-]+$/;

export function nameError(v: string): string {
  const s = v.trim();
  if (!s) return "Enter your full name.";
  if (s.length < 2) return "Enter your full name, not just an initial.";
  if (!NAME.test(s)) return "Use letters, spaces, dots, hyphens or apostrophes only.";
  return "";
}

export function emailError(v: string): string {
  const s = v.trim();
  if (!s) return "Enter your email address.";
  if (!EMAIL.test(s)) return "Enter a valid email address, like name@example.com.";
  return "";
}

/** Optional. When given: digits with an optional leading +, spaces, dots, dashes or brackets; 7 to 15 digits. */
export function phoneError(v: string): string {
  const s = v.trim();
  if (!s) return "";
  const digits = s.replace(/\D/g, "").length;
  if (!PHONE_CHARS.test(s) || digits < 7 || digits > 15) return "Enter a valid phone number, like +91 98765 43210.";
  return "";
}

export function cvError(file: { name: string; size: number } | null | undefined): string {
  if (!file || !file.name) return "Attach your CV.";
  if (!/\.(pdf|docx)$/i.test(file.name)) return "Your CV must be a PDF or DOCX file.";
  if (file.size === 0) return "That file is empty. Choose your CV again.";
  if (file.size > MAX_CV_MB * 1024 * 1024) return `Your CV must be smaller than ${MAX_CV_MB}MB.`;
  return "";
}

export const consentError = (checked: boolean) => (checked ? "" : "Tick the box to agree to how we use your details.");
