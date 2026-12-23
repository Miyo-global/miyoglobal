"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { decideMember, giveFeedback, registerCompany, requestToJoin, saveRequirement, submitRequirement, submitVerification, updateCompany } from "@/server/recruit/companies";
import { readUpload, type Upload } from "@/server/recruit/documents";
import { AppError } from "@/server/recruit/errors";
import { lines, requireActor, run, str, type ActionState } from "@/server/recruit/web";

const refresh = () => revalidatePath("/company", "layout");
const company = (f: FormData) => ({ legalName: str(f, "legalName"), displayName: str(f, "displayName"), website: str(f, "website"), country: str(f, "country"), city: str(f, "city"), sizeBand: str(f, "sizeBand"), about: str(f, "about") });

export async function registerAction(_: ActionState, f: FormData) {
  return run(async () => {
    await registerCompany(await requireActor(), company(f), str(f, "title"));
    refresh();
    redirect("/company/verification");
  });
}
export async function joinAction(_: ActionState, f: FormData) {
  return run(async () => {
    await requestToJoin(await requireActor(), str(f, "title"));
    refresh();
  });
}
export async function updateCompanyAction(_: ActionState, f: FormData) {
  return run(async () => {
    await updateCompany(await requireActor(), Number(str(f, "version")), company(f));
    refresh();
    return "Company profile saved.";
  });
}
export async function decideMemberAction(_: ActionState, f: FormData) {
  return run(async () => {
    await decideMember(await requireActor(), str(f, "id"), str(f, "decision") as "ACTIVE");
    refresh();
  });
}
export async function verificationAction(_: ActionState, f: FormData) {
  return run(async () => {
    const files: Upload[] = [];
    const picked = f.getAll("documents").filter((x) => x instanceof File && x.size > 0);
    if (picked.length > 3) throw new AppError("INVALID", "Attach up to three documents.");
    for (const x of picked) files.push((await readUpload(x))!);
    await submitVerification(await requireActor(), { registrationType: str(f, "registrationType"), registrationNumber: str(f, "registrationNumber"), note: str(f, "note") }, files);
    refresh();
    return "Sent for review.";
  });
}
export async function saveRequirementAction(_: ActionState, f: FormData) {
  return run(async () => {
    const actor = await requireActor();
    const r = await saveRequirement(actor, str(f, "id") || null, Number(str(f, "version")), {
      title: str(f, "title"), openings: Number(str(f, "openings")), location: str(f, "location"), workMode: str(f, "workMode"), employmentType: str(f, "employmentType"),
      experience: str(f, "experience"), mustHave: lines(f, "mustHave"), niceToHave: lines(f, "niceToHave"), budget: str(f, "budget"), startBy: str(f, "startBy"), description: str(f, "description"),
    });
    refresh();
    redirect(`/company/requirements/${r.id}`);
  });
}
export async function submitRequirementAction(_: ActionState, f: FormData) {
  return run(async () => {
    await submitRequirement(await requireActor(), str(f, "id"));
    refresh();
  });
}
export async function feedbackAction(_: ActionState, f: FormData) {
  return run(async () => {
    await giveFeedback(await requireActor(), str(f, "itemId"), { decision: str(f, "decision"), comment: str(f, "comment") });
    refresh();
    return "Feedback sent to MIYO Desk.";
  });
}
