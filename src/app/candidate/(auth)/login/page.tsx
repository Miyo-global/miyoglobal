import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthIntro } from "@/components/candidate/ui";
import { LoginPanel } from "@/components/candidate/LoginPanel";
import { currentCandidateId } from "@/server/candidates";
import { googleEnabled, safeNext } from "@/server/google";

export const metadata: Metadata = { title: { absolute: "Candidate Login | MIYO Global" }, alternates: { canonical: "/candidate/login" } };

export default async function CandidateLoginPage({ searchParams }: { searchParams: Promise<{ google?: string; link?: string; next?: string }> }) {
  const { google, link, next } = await searchParams;
  if (await currentCandidateId()) redirect(safeNext(next) ?? "/candidate");
  return (
    <>
      <AuthIntro title="Candidate Portal" text="Sign in to apply, refer, track applications, and manage your profile." />
      <LoginPanel google={googleEnabled()} googleFailed={google === "failed"} linkFailed={link === "failed"} next={safeNext(next)} />
    </>
  );
}
