import { randomUUID } from "node:crypto";
import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import { UPLOADS_DIR } from "./db";

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
  "image/heic": "heic",
  "image/heif": "heif",
};

/** Persist an uploaded image and return its generated file name. */
export async function saveUpload(file: File): Promise<string> {
  await mkdir(UPLOADS_DIR, { recursive: true });

  const extension = EXTENSIONS[file.type] ?? "bin";
  const name = `${Date.now()}-${randomUUID()}.${extension}`;
  const bytes = new Uint8Array(await file.arrayBuffer());

  await writeFile(path.join(UPLOADS_DIR, name), bytes);
  return name;
}

/** Best-effort removal of a previously stored image. */
export async function removeUpload(name: string): Promise<void> {
  try {
    await unlink(path.join(UPLOADS_DIR, path.basename(name)));
  } catch {
    // Already gone — nothing to do.
  }
}
