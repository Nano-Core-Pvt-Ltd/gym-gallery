import { cookies } from "next/headers";

import { SESSION_COOKIE, verifySessionToken } from "./session";

/** Verify the session cookie for the current request. */
export async function isAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return verifySessionToken(store.get(SESSION_COOKIE)?.value);
}

export function unauthorized(): Response {
  return Response.json({ error: "unauthorized" }, { status: 401 });
}
