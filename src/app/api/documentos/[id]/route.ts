import { z } from "zod";

import { getSession } from "@/auth/current-user";
import { db } from "@/db/client";
import { getMembership } from "@/data/server/queries";
import { can } from "@/domain/permissions";
import { getStorage } from "@/storage";

/**
 * Opens a booking document: checks the session and the role on the document's property,
 * then redirects to a short-lived signed URL. Links to it can be shared inside the app
 * safely because every click is re-authorized.
 */
export async function GET(_request: Request, ctx: RouteContext<"/api/documentos/[id]">) {
  const { id } = await ctx.params;
  if (!(await getSession())) return new Response("Unauthorized", { status: 401 });
  if (!z.uuid().safeParse(id).success) return new Response("Not found", { status: 404 });

  const doc = await db.query.bookingDocument.findFirst({
    where: (d, { eq }) => eq(d.id, id),
    with: { booking: { columns: { propertyId: true } } },
  });
  const membership = doc ? await getMembership(doc.booking.propertyId) : null;
  // Same answer for "doesn't exist" and "not yours", so ids can't be probed.
  if (!doc || !membership || !can(membership.role, "document:view")) {
    return new Response("Not found", { status: 404 });
  }

  const storage = getStorage();
  const stored = await storage.inspect(doc.storageKey, 1);
  if (!stored) {
    return new Response(
      "Este documento no tiene un archivo guardado (por ejemplo, un dato de ejemplo).",
      { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } },
    );
  }
  const url = await storage.presignDownload(doc.storageKey, {
    contentType: doc.contentType,
    fileName: doc.fileName,
  });
  // The signed URL works for anyone holding it for a few minutes: keep it out of shared caches
  // and out of the Referer of whatever the document links to.
  return new Response(null, {
    status: 302,
    headers: {
      Location: url,
      "Cache-Control": "private, no-store",
      "Referrer-Policy": "no-referrer",
    },
  });
}
