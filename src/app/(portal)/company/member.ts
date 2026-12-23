import "server-only";
import { redirect } from "next/navigation";
import { pageActor } from "@/server/recruit/web";

/** Company pages that need an active membership. Everyone else goes to onboarding. */
export async function memberActor() {
  const actor = await pageActor("company");
  if (!actor.company) redirect("/company/onboarding");
  return actor;
}
