"use server";

import { headers } from "next/headers";
import { getAuth } from "@/server/auth";

/** The caller loads /login itself: a redirect here is resolved without the Studio host and would reach the public site's /login. */
export async function signOut() {
  await getAuth().api.signOut({ headers: await headers() });
}
