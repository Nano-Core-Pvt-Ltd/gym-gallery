import type { NextRequest } from "next/server";

import { weekKey, weekStartOf } from "@/lib/date";
import { getBodyPhotos, insertBodyPhoto } from "@/lib/db";
import { isAuthenticated, unauthorized } from "@/lib/server-auth";
import { saveUpload } from "@/lib/storage";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export async function GET() {
  if (!(await isAuthenticated())) return unauthorized();
  return Response.json({ photos: getBodyPhotos() });
}

export async function POST(request: NextRequest) {
  if (!(await isAuthenticated())) return unauthorized();

  const form = await request.formData();
  const date = String(form.get("date") ?? "");
  const rawWeight = form.get("weight");
  const rawPose = form.get("pose");
  const rawNote = form.get("note");
  const image = form.get("image");

  if (!DATE_PATTERN.test(date)) {
    return Response.json({ error: "invalid_date" }, { status: 400 });
  }
  if (!(image instanceof File) || image.size === 0) {
    return Response.json({ error: "missing_image" }, { status: 400 });
  }

  let weight: number | null = null;
  if (typeof rawWeight === "string" && rawWeight.trim()) {
    const parsed = Number(rawWeight);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      return Response.json({ error: "invalid_weight" }, { status: 400 });
    }
    weight = parsed;
  }

  const pose = typeof rawPose === "string" && rawPose.trim() ? rawPose.trim() : null;
  const note = typeof rawNote === "string" && rawNote.trim() ? rawNote.trim() : null;

  const filename = await saveUpload(image);
  const photo = insertBodyPhoto({
    date,
    week_start: weekStartOf(date),
    week_key: weekKey(date),
    weight,
    pose,
    note,
    image: filename,
  });

  return Response.json({ photo }, { status: 201 });
}
