/**
 * Brand colours for generated images (next/og cannot read CSS variables). Mirrors src/styles/tokens.css;
 * the hex check allows this file and tokens.css only.
 */
export const BRAND = {
  navy: "#0b192f",
  gold: "#e0b458",
  paper: "#faf8f4",
  onNavy: "#f4f1e9",
} as const;

/** Colours for HTML emails (mail clients need literal values). */
export const EMAIL = {
  navy: BRAND.navy,
  gold: BRAND.gold,
  ink: "#1f2937",
  muted: "#6b7280",
  page: "#f3f4f6",
  card: "#ffffff",
  footer: "#f9fafb",
  line: "#e5e7eb",
  codeBg: "#f6f3ea",
  codeLine: "#eadfc2",
} as const;
