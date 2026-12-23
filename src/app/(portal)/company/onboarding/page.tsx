import { redirect } from "next/navigation";
import { ActionForm } from "@/components/portal/forms";
import { Field, Notice, PageHead } from "@/components/portal/ui";
import { companyState } from "@/server/recruit/companies";
import { emailDomain } from "@/server/recruit/identity";
import { pageActor } from "@/server/recruit/web";
import { joinAction, registerAction } from "../actions";
import { CompanyFields } from "../CompanyFields";

export const metadata = { title: "Set up your company" };

export default async function OnboardingPage() {
  const actor = await pageActor("company");
  if (actor.company) redirect("/company/dashboard");
  const { state, companyName } = await companyState(actor);
  const domain = emailDomain(actor.email);
  const title = <Field label="Your role at the company" name="title" optional maxLength={120} autoComplete="organization-title" />;
  if (state === "REQUESTED") return <><PageHead title="Your request is waiting" /><Notice>We asked {companyName} to let you in. You get access when an owner there or MIYO Desk approves it.</Notice></>;
  if (state === "DECLINED" || state === "REMOVED") return <><PageHead title="You do not have access" /><Notice tone="err">Your access to {companyName} was {state === "DECLINED" ? "not approved" : "removed"}. Speak to the owner of the company account, or contact MIYO.</Notice></>;
  if (state === "CAN_REQUEST")
    return (
      <>
        <PageHead title={`${companyName} is already on MIYO`} lead={`It uses ${domain}, the same as your email. An owner there needs to approve you before you see anything.`} />
        <ActionForm action={joinAction} submit="Ask to join" busy="Sending…">{title}</ActionForm>
      </>
    );
  return (
    <>
      <PageHead title="Set up your company" lead={`This creates a workspace for ${domain}. Colleagues with the same address can ask to join it.`} />
      <ActionForm action={registerAction} submit="Create company">
        <CompanyFields />
        {title}
      </ActionForm>
    </>
  );
}
