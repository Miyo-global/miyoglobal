"use server";

import { revalidatePath } from "next/cache";
import { removeCv, saveCv, saveProfile, setShareConsent, withdrawApplication } from "@/server/recruit/applications";
import { readUpload } from "@/server/recruit/documents";
import { numOrNull, requireActor, run, str, type ActionState } from "@/server/recruit/web";

const refresh = () => revalidatePath("/candidate", "layout");

export async function saveProfileAction(_: ActionState, f: FormData) {
  return run(async () => {
    await saveProfile(await requireActor(), { fullName: str(f, "fullName"), phone: str(f, "phone"), location: str(f, "location"), headline: str(f, "headline"), experienceYears: numOrNull(f, "experienceYears"), experience: str(f, "experience"), skills: str(f, "skills").split(/[,\n]/).map((s) => s.trim()).filter(Boolean) });
    refresh();
    return "Profile saved.";
  });
}
export async function saveCvAction(_: ActionState, f: FormData) {
  return run(async () => {
    await saveCv(await requireActor(), await readUpload(f.get("cv")));
    refresh();
    return "CV saved.";
  });
}
export async function removeCvAction() {
  return run(async () => {
    await removeCv(await requireActor());
    refresh();
  });
}
export async function withdrawAction(_: ActionState, f: FormData) {
  return run(async () => {
    await withdrawApplication(await requireActor(), str(f, "id"));
    refresh();
  });
}
export async function shareConsentAction(_: ActionState, f: FormData) {
  return run(async () => {
    await setShareConsent(await requireActor(), str(f, "id"), str(f, "on") === "1");
    refresh();
    return "Choice saved.";
  });
}
