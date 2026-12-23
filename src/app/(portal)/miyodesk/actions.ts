"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { setApplicationStatus } from "@/server/recruit/applications";
import { assignRequirement, decideMember, decideRequirement, decideVerification, shareCandidate, unshareCandidate } from "@/server/recruit/companies";
import { assignJob, createJob, decideRevision, duplicateJob, moveJob, updateJob, type JobMove } from "@/server/recruit/jobs";
import { changeStaffRole, inviteStaff, resetStaffMfa, revokeInvitation, revokeStaffSessions, setStaffSuspended } from "@/server/recruit/staff";
import { lines, numOrNull, requireActor, run, str, type ActionState } from "@/server/recruit/web";

const refresh = () => {
  revalidatePath("/miyodesk", "layout");
  revalidatePath("/apply");
};

const jobFrom = (f: FormData) => ({
  title: str(f, "title"), companyName: str(f, "companyName"), showCompany: f.get("showCompany") === "on", description: str(f, "description"),
  responsibilities: lines(f, "responsibilities"), requiredSkills: lines(f, "requiredSkills"), preferredSkills: lines(f, "preferredSkills"), qualifications: lines(f, "qualifications"),
  experienceMin: numOrNull(f, "experienceMin"), experienceMax: numOrNull(f, "experienceMax"), salaryMin: numOrNull(f, "salaryMin"), salaryMax: numOrNull(f, "salaryMax"),
  salaryCurrency: str(f, "salaryCurrency"), showSalary: f.get("showSalary") === "on", location: str(f, "location"), country: str(f, "country"), workMode: str(f, "workMode"),
  employmentType: str(f, "employmentType"), sector: str(f, "sector"), department: str(f, "department"), openings: Number(str(f, "openings")), deadline: str(f, "deadline"),
});

export async function createJobAction(_: ActionState, f: FormData) {
  return run(async () => {
    const job = await createJob(await requireActor(), jobFrom(f), { internalNotes: str(f, "internalNotes"), managerId: str(f, "managerId"), requirementId: str(f, "requirementId") || undefined });
    refresh();
    redirect(`/miyodesk/jobs/${job.id}`);
  });
}
export async function updateJobAction(_: ActionState, f: FormData) {
  return run(async () => {
    const id = str(f, "id");
    const { result } = await updateJob(await requireActor(), id, Number(str(f, "version")), jobFrom(f), str(f, "internalNotes"));
    refresh();
    redirect(`/miyodesk/jobs/${id}?${result}=1`);
  });
}
export async function moveJobAction(_: ActionState, f: FormData) {
  return run(async () => {
    await moveJob(await requireActor(), str(f, "id"), str(f, "move") as JobMove, Number(str(f, "version")), str(f, "note"));
    refresh();
  });
}
export async function decideRevisionAction(_: ActionState, f: FormData) {
  return run(async () => {
    await decideRevision(await requireActor(), str(f, "id"), str(f, "approve") === "1", str(f, "note"));
    refresh();
  });
}
export async function assignJobAction(_: ActionState, f: FormData) {
  return run(async () => {
    await assignJob(await requireActor(), str(f, "id"), str(f, "managerId") || null);
    refresh();
    return "Assignment saved.";
  });
}
export async function duplicateJobAction(_: ActionState, f: FormData) {
  return run(async () => {
    const job = await duplicateJob(await requireActor(), str(f, "id"));
    refresh();
    redirect(`/miyodesk/jobs/${job.id}/edit`);
  });
}
export async function applicationStatusAction(_: ActionState, f: FormData) {
  return run(async () => {
    await setApplicationStatus(await requireActor(), str(f, "id"), str(f, "from"), str(f, "to"), str(f, "note"));
    refresh();
    return "Saved.";
  });
}
export async function shareAction(_: ActionState, f: FormData) {
  return run(async () => {
    await shareCandidate(await requireActor(), str(f, "id"), str(f, "summary"));
    refresh();
    return "Shared with the company.";
  });
}
export async function unshareAction(_: ActionState, f: FormData) {
  return run(async () => {
    await unshareCandidate(await requireActor(), str(f, "id"));
    refresh();
  });
}
export async function verificationDecisionAction(_: ActionState, f: FormData) {
  return run(async () => {
    await decideVerification(await requireActor(), str(f, "id"), str(f, "approve") === "1", str(f, "note"));
    refresh();
  });
}
export async function deskMemberAction(_: ActionState, f: FormData) {
  return run(async () => {
    await decideMember(await requireActor(), str(f, "id"), str(f, "decision") as "ACTIVE");
    refresh();
  });
}
export async function requirementDecisionAction(_: ActionState, f: FormData) {
  return run(async () => {
    await decideRequirement(await requireActor(), str(f, "id"), str(f, "to"), str(f, "note"));
    refresh();
  });
}
export async function assignRequirementAction(_: ActionState, f: FormData) {
  return run(async () => {
    await assignRequirement(await requireActor(), str(f, "id"), str(f, "managerId") || null);
    refresh();
    return "Assignment saved.";
  });
}
export async function inviteAction(_: ActionState, f: FormData) {
  return run(async () => {
    await inviteStaff(await requireActor(), { email: str(f, "email"), name: str(f, "name"), role: str(f, "role") });
    refresh();
    return "Invitation sent. It works once, for 72 hours.";
  });
}
export async function revokeInviteAction(_: ActionState, f: FormData) {
  return run(async () => {
    await revokeInvitation(await requireActor(), str(f, "id"));
    refresh();
  });
}
export async function staffAction(_: ActionState, f: FormData) {
  return run(async () => {
    const actor = await requireActor(), id = str(f, "id"), what = str(f, "what");
    if (what === "suspend" || what === "reactivate") await setStaffSuspended(actor, id, what === "suspend");
    else if (what === "sessions") await revokeStaffSessions(actor, id);
    else if (what === "mfa") await resetStaffMfa(actor, id);
    else if (what === "ADMIN" || what === "MANAGER") await changeStaffRole(actor, id, what);
    refresh();
  });
}
