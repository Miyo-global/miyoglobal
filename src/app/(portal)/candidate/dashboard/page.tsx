import Link from "next/link";
import { ApplicationsTable } from "../ApplicationsTable";
import { BTN, Empty, Facts, LINK, PageHead, Section } from "@/components/portal/ui";
import { getProfile, myApplications } from "@/server/recruit/applications";
import { pageActor } from "@/server/recruit/web";

export const metadata = { title: "Dashboard" };

export default async function CandidateDashboard() {
  const actor = await pageActor("candidate");
  const [{ profile, cvName }, apps] = await Promise.all([getProfile(actor), myApplications(actor)]);
  const missing = [!profile.fullName && "your name", !profile.phone && "a phone number", !profile.location && "your location", !profile.skills.length && "skills", !cvName && "a CV"].filter(Boolean) as string[];
  return (
    <>
      <PageHead title={profile.fullName ? `Hello, ${profile.fullName.split(" ")[0]}` : "Welcome to MIYO"} lead={missing.length ? `Your profile still needs ${new Intl.ListFormat("en").format(missing)}.` : "Your profile is ready to use."}>
        {missing.length > 0 && <Link href="/candidate/profile" className={BTN.secondary}>Complete profile</Link>}
        <Link href="/apply" className={BTN.primary}>Browse open jobs</Link>
      </PageHead>
      <Section title="Applications" aside={apps.length > 5 && <Link className={LINK} href="/candidate/applications">See all {apps.length}</Link>}>
        {apps.length ? <ApplicationsTable rows={apps.slice(0, 5)} /> : <Empty>You have not applied for anything yet. Pick a role from the open jobs and it will show here.</Empty>}
      </Section>
      <Section title="Your details" aside={<Link className={LINK} href="/candidate/profile">Edit</Link>}>
        <Facts items={[["Email (verified)", actor.email], ["Phone", profile.phone || "Not added"], ["Location", profile.location || "Not added"], ["Experience", profile.experienceYears === null ? "Not added" : `${profile.experienceYears} years`], ["Skills", profile.skills.join(", ") || "Not added"], ["CV", profile.cvId && cvName ? <a className={LINK} href={`/api/recruit/files/${profile.cvId}`}>{cvName}</a> : "Not added"]]} />
      </Section>
    </>
  );
}
