import { IndustryPage, industryMeta } from "@/components/company/IndustryPage";
import { industryBySlug } from "@/content/company";

const industry = industryBySlug("healthcare-life-sciences")!;

export const metadata = industryMeta(industry);

export default function Page() {
  return <IndustryPage industry={industry} />;
}
