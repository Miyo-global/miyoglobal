import { notFound } from "next/navigation";
import { portalEnabled } from "@/server/candidates";

/** Careers pages exist only where the candidate portal is on (staging). */
export default function CareersLayout({ children }: { children: React.ReactNode }) {
  if (!portalEnabled()) notFound();
  return children;
}
