import { LocationPage, locationMeta } from "@/components/company/LocationPage";
import { OFFICES } from "@/content/site";

const office = OFFICES.find((o) => o.slug === "ras-al-khaimah")!;

export const metadata = locationMeta(office);

export default function Page() {
  return <LocationPage office={office} />;
}
