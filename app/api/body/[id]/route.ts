import { deleteBodyPhoto, updateBodyPhotoNote } from "@/lib/db";
import { isAuthenticated, unauthorized } from "@/lib/server-auth";
import { removeUpload } from "@/lib/storage";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) return unauthorized();

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { note?: unknown } | null;
  const rawNote = body?.note;
  const note = typeof rawNote === "string" && rawNote.trim() ? rawNote.trim() : null;

  const photo = updateBodyPhotoNote(Number(id), note);
  if (!photo) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  return Response.json({ photo });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) return unauthorized();

  const { id } = await context.params;
  const photo = deleteBodyPhoto(Number(id));
  if (!photo) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  await removeUpload(photo.image);
  return Response.json({ ok: true });
}
