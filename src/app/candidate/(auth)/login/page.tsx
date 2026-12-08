import type { Metadata } from "next";
import { AuthIntro } from "@/components/candidate/ui";
import { LoginPanel } from "@/components/candidate/LoginPanel";

export const metadata: Metadata = { title: { absolute: "Candidate Login | MIYO Global" }, alternates: { canonical: "/candidate/login" } };

export default function CandidateLoginPage() {
  return (
    <>
      <AuthIntro title="Candidate Portal" text="Track applications, manage your profile, and respond to interview schedules or offers." />
      <LoginPanel />
    </>
  );
}
