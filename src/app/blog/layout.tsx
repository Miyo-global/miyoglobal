import type { Metadata } from "next";
import { SiteShell } from "@/components/shell/SiteShell";
import { SITE_URL } from "@/lib/seo";
import "@/styles/tokens.css";
import "@/styles/base.css";
import "@/styles/ui.css";
import "@/styles/shell.css";
import "@/styles/pages.css";
import "./blog.css";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "MIYO Global",
};

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return <SiteShell active="/insights">{children}</SiteShell>;
}
