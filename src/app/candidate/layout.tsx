import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import { portalEnabled } from "@/server/candidates";
import "@/styles/site.css";

// Private account pages: never indexed, on any host.
export const metadata: Metadata = { metadataBase: new URL(SITE_URL), applicationName: SITE_NAME, title: { absolute: "Candidate Portal | MIYO Global" }, robots: { index: false, follow: false } };

/** Candidate portal (Stitch candidate_* designs). Staging only (CANDIDATE_PORTAL=true). */
export default function CandidateLayout({ children }: { children: React.ReactNode }) {
  if (!portalEnabled()) notFound();
  return <div className="min-h-screen flex flex-col bg-surface-container-low text-on-surface font-body antialiased">{children}</div>;
}
