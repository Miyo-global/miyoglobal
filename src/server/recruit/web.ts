import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { after } from "next/server";
import { notFound, redirect } from "next/navigation";
import { isStaff, type Actor } from "./authz";
import { recruitOpen } from "./env";
import { AppError } from "./errors";
import { homeFor, sessionState, type RequestInfo } from "./identity";

export function infoFrom(h: Headers): RequestInfo {
  return { headers: h, requestId: h.get("x-vercel-id") ?? crypto.randomUUID(), ip: h.get("x-real-ip") ?? h.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown", userAgent: h.get("user-agent") ?? "" };
}
export const requestInfo = async (): Promise<RequestInfo> => ({ ...infoFrom(new Headers(await headers())), defer: (work) => after(work) });

/** Read once per request and shared by the layout and the page. */
export const currentState = cache(async () => (recruitOpen() ? sessionState(await requestInfo()) : ({ state: "none" } as const)));

export type Area = "candidate" | "company" | "miyodesk";
const inArea = (a: Actor, area: Area) => (area === "miyodesk" ? isStaff(a.role) : a.role === area.toUpperCase());

/** Every portal page starts here. Services check permissions again on their own. */
export async function pageActor(area: Area): Promise<Actor> {
  if (!recruitOpen()) notFound();
  const s = await currentState();
  if (s.state === "mfa") redirect("/login/authenticator");
  if (s.state === "none") redirect(`/login/${area}`);
  if (!inArea(s.actor, area)) redirect(homeFor(s.actor.role));
  return s.actor;
}

/** Loads a record for a page: "not found" and "not allowed" both show the 404 page. */
export async function orNotFound<T>(p: Promise<T>): Promise<T> {
  try {
    return await p;
  } catch (e) {
    if (e instanceof AppError && (e.code === "NOT_FOUND" || e.code === "FORBIDDEN")) notFound();
    throw e;
  }
}

export async function requireActor(): Promise<Actor> {
  if (!recruitOpen()) throw new AppError("UNAVAILABLE", "Recruitment is closed on this site.");
  const s = await sessionState(await requestInfo());
  if (s.state !== "ok") throw new AppError("UNAUTHENTICATED", "Your session ended. Sign in again.");
  return s.actor;
}

export type ActionState = { ok: boolean; message: string; at: number } | null;

/** Runs a server action. Expected failures become a message on the form; anything else is logged by name and hidden. */
export async function run(fn: () => Promise<string | void>): Promise<ActionState> {
  try {
    if (!recruitOpen()) throw new AppError("UNAVAILABLE", "Recruitment is closed on this site.");
    return { ok: true, message: (await fn()) ?? "", at: Date.now() };
  } catch (e) {
    if (e instanceof AppError) return { ok: false, message: e.message, at: Date.now() };
    if (e && typeof e === "object" && "digest" in e) throw e;
    console.error("recruit action failed", e instanceof Error ? e.name : "unknown");
    return { ok: false, message: "Something went wrong and nothing was saved. Try again.", at: Date.now() };
  }
}

/** Postgres cannot store NUL characters, so they are dropped where text comes in. */
export const clean = (s: string) => s.replaceAll("\u0000", "");
export const str = (f: FormData, k: string) => clean(String(f.get(k) ?? "")).trim();
export const lines = (f: FormData, k: string) => str(f, k).split("\n").map((s) => s.replace(/^[•*-]\s*/, "").trim()).filter(Boolean);
export const numOrNull = (f: FormData, k: string) => (str(f, k) === "" ? null : Number(str(f, k)));

export type Search = Promise<Record<string, string | string[] | undefined>>;
export const one = (sp: Awaited<Search>, k: string) => {
  const v = sp[k];
  return clean((Array.isArray(v) ? v[0] : v) ?? "").trim() || undefined;
};
