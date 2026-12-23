import { Field, Select } from "@/components/portal/ui";
import { COUNTRIES, SIZE_BANDS } from "@/server/recruit/companies";

type Values = Partial<Record<"legalName" | "displayName" | "website" | "country" | "city" | "sizeBand" | "about", string>>;

export function CompanyFields({ v = {}, lockName }: { v?: Values; lockName?: boolean }) {
  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Registered name" name="legalName" required maxLength={160} defaultValue={v.legalName} readOnly={lockName} hint={lockName ? "Used for verification. Contact MIYO to change it." : "As on your registration certificate."} />
        <Field label="Name people know" name="displayName" required maxLength={120} defaultValue={v.displayName} />
        <Field label="Website" name="website" type="url" optional maxLength={200} placeholder="https://" defaultValue={v.website} />
        <Field label="City" name="city" optional maxLength={80} defaultValue={v.city} />
        <Select label="Country" name="country" options={Object.entries(COUNTRIES)} value={v.country ?? "IN"} />
        <Select label="Company size" name="sizeBand" options={SIZE_BANDS.map((s) => [s, `${s} people`] as const)} value={v.sizeBand} all="Not stated" />
      </div>
      <Field label="About the company" name="about" optional rows={4} maxLength={2000} defaultValue={v.about} />
    </>
  );
}
