/** CV / resume checks shared by /api/referral and /api/candidate: PDF or DOCX, at most 3 MB, verified by magic bytes. */
export const MAX_RESUME_BYTES = 3 * 1024 * 1024;
export const RESUME_MIME = ["application/pdf", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"] as const;
export const RESUME_ERROR = "Resume must be a PDF or DOCX under 3MB";

export function resumeBytesOk(bytes: Uint8Array, name: string): boolean {
  if (bytes.length === 0 || bytes.length > MAX_RESUME_BYTES) return false;
  const lower = name.toLowerCase();
  if (lower.endsWith(".pdf")) return String.fromCharCode(...bytes.subarray(0, 5)) === "%PDF-";
  if (lower.endsWith(".docx")) return bytes[0] === 0x50 && bytes[1] === 0x4b;
  return false;
}

export function resumeOk(base64: string, name: string): boolean {
  return resumeBytesOk(Buffer.from(base64, "base64"), name);
}
