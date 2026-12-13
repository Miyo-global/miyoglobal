import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import { portalEnabled } from "@/server/candidates";
import "@/styles/site.css";

export const metadata: Metadata = { metadataBase: new URL(SITE_URL), applicationName: SITE_NAME };

/** The focused apply flow (Stitch apply_for_job): its own slim header, no site nav or footer. Staging only. */
export default function ApplyLayout({ children }: { children: React.ReactNode }) {
  if (!portalEnabled()) notFound();
  return <div className="min-h-screen flex flex-col bg-surface-container-low text-on-surface font-body antialiased">{children}</div>;
}
