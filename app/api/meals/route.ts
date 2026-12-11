import type { NextRequest } from "next/server";

import { getMeal, getMealsByDate, upsertMeal } from "@/lib/db";
import { isAuthenticated, unauthorized } from "@/lib/server-auth";
import { removeUpload, saveUpload } from "@/lib/storage";
import { MEAL_TYPES } from "@/lib/types";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export async function GET(request: NextRequest) {
  if (!(await isAuthenticated())) return unauthorized();

  const date = request.nextUrl.searchParams.get("date") ?? "";
  if (!DATE_PATTERN.test(date)) {
    return Response.json({ error: "invalid_date" }, { status: 400 });
  }

  return Response.json({ date, meals: getMealsByDate(date) });
}

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) return unauthorized();

  const form = await request.formData();
  const date = String(form.get("date") ?? "");
  const type = String(form.get("type") ?? "");
  const rawNote = form.get("note");
  const note = typeof rawNote === "string" && rawNote.trim() ? rawNote.trim() : null;
  const image = form.get("image");

  if (!DATE_PATTERN.test(date) || !(MEAL_TYPES as string[]).includes(type)) {
    return Response.json({ error: "invalid_payload" }, { status: 400 });
  }
  if (!(image instanceof File) || image.size === 0) {
    return Response.json({ error: "missing_image" }, { status: 400 });
  }

  const previous = getMeal(date, type);
  const filename = await saveUpload(image);
  const meal = upsertMeal({ date, type, image: filename, note });

  if (previous && previous.image !== filename) {
    await removeUpload(previous.image);
  }

  return Response.json({ meal }, { status: 201 });
}
