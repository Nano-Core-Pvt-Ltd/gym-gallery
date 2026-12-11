import { NextResponse } from "next/server";

import { createSessionToken, expectedPin, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/session";

export async function POST(request: Request) {
  let pin = "";
  try {
    const body = (await request.json()) as { pin?: unknown };
    if (typeof body?.pin === "string") {
      pin = body.pin.trim();
    }
  } catch {
    return NextResponse.json({ error: "invalid_request" }, { status: 400 });
  }

  if (!pin || pin !== expectedPin()) {
    return NextResponse.json({ error: "invalid_pin" }, { status: 401 });
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
    secure: process.env.NODE_ENV === "production",
  });
  return response;
}
