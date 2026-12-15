import type { Metadata } from "next";
import { SiteShell } from "@/components/shell/SiteShell";
import { SITE_NAME, SITE_URL } from "@/lib/seo";
import "@/styles/site.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
};

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell>{children}</SiteShell>;
}
