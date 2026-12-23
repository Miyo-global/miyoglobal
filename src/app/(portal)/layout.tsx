import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { recruitOpen } from "@/server/recruit/env";
import "@/styles/site.css";

export const metadata: Metadata = { title: { default: "MIYO Global", template: "%s | MIYO Global" }, robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  if (!recruitOpen()) notFound();
  return children;
}
