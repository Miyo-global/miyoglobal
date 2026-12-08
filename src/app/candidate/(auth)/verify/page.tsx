import type { Metadata } from "next";
import { AuthIntro } from "@/components/candidate/ui";
import { TokenForm } from "@/components/candidate/TokenForm";

export const metadata: Metadata = { title: { absolute: "Verify your email | MIYO Global" } };

export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const { token } = await searchParams;
  return (
    <>
      <AuthIntro title="Verify your email" text="Confirm your email address to open your Candidate Portal." />
      <TokenForm kind="verify" token={typeof token === "string" ? token.slice(0, 500) : ""} />
    </>
  );
}
