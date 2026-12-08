import type { Metadata } from "next";
import { AuthIntro } from "@/components/candidate/ui";
import { TokenForm } from "@/components/candidate/TokenForm";

export const metadata: Metadata = { title: { absolute: "Reset your password | MIYO Global" } };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  return (
    <>
      <AuthIntro title="Reset your password" text="Choose a new password for your Candidate Portal account." />
      <TokenForm kind="reset" token={typeof token === "string" ? token.slice(0, 500) : ""} />
    </>
  );
}
