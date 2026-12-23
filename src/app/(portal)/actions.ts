"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { homeFor, requestCode, safeNext, signOut, signOutEverywhere, startMfa, verifyCode, verifyMfa, type LoginKind } from "@/server/recruit/identity";
import { markAllRead } from "@/server/recruit/notify";
import { acceptInvitation } from "@/server/recruit/staff";
import { currentState, requestInfo, requireActor, run, str, type ActionState } from "@/server/recruit/web";

const kindOf = (f: FormData): LoginKind => {
  const k = str(f, "kind");
  return k === "company" || k === "staff" ? k : "candidate";
};

export async function sendCodeAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(async () => {
    await requestCode(kindOf(f), str(f, "email"), await requestInfo());
  });
}

export async function verifyCodeAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(async () => {
    const { role } = await verifyCode(kindOf(f), str(f, "email"), str(f, "code"), await requestInfo());
    if (role === "staff") redirect("/login/authenticator");
    redirect(safeNext(str(f, "next"), role === "company" ? "COMPANY" : "CANDIDATE"));
  });
}

export async function startMfaAction(): Promise<{ key: string; uri: string; recoveryCodes: string[] } | { error: string }> {
  let setup: Awaited<ReturnType<typeof startMfa>> | null = null;
  const r = await run(async () => {
    setup = await startMfa(await requestInfo());
  });
  return setup ?? { error: r?.message || "We could not start the setup." };
}

export async function verifyMfaAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(async () => {
    await verifyMfa(str(f, "code"), await requestInfo());
    redirect("/miyodesk/dashboard");
  });
}

export async function acceptInvitationAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(async () => {
    const { email } = await acceptInvitation(str(f, "token"), await requestInfo());
    redirect(`/login/miyodesk?email=${encodeURIComponent(email)}&accepted=1`);
  });
}

export async function signOutAction() {
  await signOut(await requestInfo());
  redirect("/login");
}

export async function signOutEverywhereAction(_: ActionState, f: FormData): Promise<ActionState> {
  return run(async () => {
    const keep = str(f, "keep") === "1";
    await signOutEverywhere(await requireActor(), keep);
    if (!keep) redirect("/login");
    return "Every other device is signed out.";
  });
}

export async function markReadAction() {
  const s = await currentState();
  if (s.state !== "ok") redirect("/login");
  await markAllRead(s.actor);
  revalidatePath(homeFor(s.actor.role), "layout");
}
