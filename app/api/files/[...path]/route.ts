import { readFile } from "node:fs/promises";
import path from "node:path";

import { UPLOADS_DIR } from "@/lib/db";
import { isAuthenticated, unauthorized } from "@/lib/server-auth";

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".avif": "image/avif",
  ".heic": "image/heic",
  ".heif": "image/heif",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ path: string[] }> },
) {
  if (!(await isAuthenticated())) return unauthorized();

  const { path: segments } = await context.params;
  // Strip any directory components to keep reads inside the uploads folder.
  const name = path.basename(segments.join("/"));
  const fullPath = path.join(UPLOADS_DIR, name);

  if (!fullPath.startsWith(UPLOADS_DIR)) {
    return new Response("Not found", { status: 404 });
  }

  try {
    const data = await readFile(fullPath);
    const contentType =
      CONTENT_TYPES[path.extname(name).toLowerCase()] ?? "application/octet-stream";

    return new Response(new Uint8Array(data), {
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "private, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
