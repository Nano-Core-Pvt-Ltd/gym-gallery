import { deleteMeal, updateMealNote } from "@/lib/db";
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

  const meal = updateMealNote(Number(id), note);
  if (!meal) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  return Response.json({ meal });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAuthenticated())) return unauthorized();

  const { id } = await context.params;
  const meal = deleteMeal(Number(id));
  if (!meal) {
    return Response.json({ error: "not_found" }, { status: 404 });
  }

  await removeUpload(meal.image);
  return Response.json({ ok: true });
}
