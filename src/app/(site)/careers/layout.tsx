import { notFound } from "next/navigation";
import { atsLinked } from "@/server/ats";

/** Careers pages exist only where the ATS is linked (staging). */
export default function CareersLayout({ children }: { children: React.ReactNode }) {
  if (!atsLinked()) notFound();
  return children;
}
