import { z } from "zod";

import { getSession } from "@/auth/current-user";
import { db } from "@/db/client";
import { getMembership } from "@/data/server/queries";
import { PHOTO_CONTENT_TYPE, photoStorageKey } from "@/domain/property-photo";
import { getStorage } from "@/storage";

const notFound = () => new Response("Not found", { status: 404 });

/**
 * A property's photo, for its members only. The URL carries the photo id and a new upload
 * gets a new id, so the browser can keep each one forever instead of downloading it again.
 */
export async function GET(
  _request: Request,
  ctx: RouteContext<"/api/propiedades/[id]/foto/[photoId]">,
) {
  const { id, photoId } = await ctx.params;
  if (!(await getSession())) return new Response("Unauthorized", { status: 401 });
  if (!z.uuid().safeParse(id).success || !z.uuid().safeParse(photoId).success) return notFound();

  // Same answer for "doesn't exist", "not yours" and "replaced since", so ids can't be probed.
  const membership = await getMembership(id);
  if (!membership) return notFound();
  const property = await db.query.property.findFirst({
    columns: { photoId: true },
    where: (p, { eq }) => eq(p.id, id),
  });
  if (property?.photoId !== photoId) return notFound();

  const stored = await getStorage().read(photoStorageKey(id, photoId));
  if (!stored) return notFound();
  return new Response(stored.body, {
    headers: {
      "Content-Type": PHOTO_CONTENT_TYPE,
      "Content-Length": String(stored.size),
      "Cache-Control": "private, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
