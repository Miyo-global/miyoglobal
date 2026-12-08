import type { Metadata } from "next";
import { AuthIntro } from "@/components/candidate/ui";
import { LoginPanel } from "@/components/candidate/LoginPanel";
import { googleEnabled } from "@/server/google";

export const metadata: Metadata = { title: { absolute: "Candidate Login | MIYO Global" }, alternates: { canonical: "/candidate/login" } };

export default async function CandidateLoginPage({ searchParams }: { searchParams: Promise<{ google?: string }> }) {
  const { google } = await searchParams;
  return (
    <>
      <AuthIntro title="Candidate Portal" text="Track applications, manage your profile, and respond to interview schedules or offers." />
      <LoginPanel google={googleEnabled()} googleFailed={google === "failed"} />
    </>
  );
}
