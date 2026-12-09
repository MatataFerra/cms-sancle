"use server";

import { eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { confirmsPropertyName } from "@/domain/property-delete";
import { getStorage } from "@/storage";

import { authorize } from "./authorize";

const uuid = z.uuid();

/**
 * Deletes a property for good: its bookings (with payments and documents), expenses, members
 * and invitations go with it (foreign keys cascade). Guests stay: they belong to the owner's
 * agenda, which other properties share. Stored files are removed once the rows are gone.
 * Returns an error message, or nothing when it's gone (the client then leaves the page).
 */
export async function deletePropertyAction(
  propertyId: string,
  typedName: string,
): Promise<string | undefined> {
  const id = uuid.parse(propertyId);
  await authorize(id, "property:delete");

  const property = await db.query.property.findFirst({
    columns: { name: true },
    where: (p, { eq }) => eq(p.id, id),
  });
  if (!property) return "Esta propiedad ya no existe.";
  if (!confirmsPropertyName(z.string().parse(typedName), property.name)) {
    return "El nombre no coincide.";
  }

  const keys = await db
    .select({ key: schema.bookingDocument.storageKey })
    .from(schema.bookingDocument)
    .innerJoin(schema.booking, eq(schema.booking.id, schema.bookingDocument.bookingId))
    .where(eq(schema.booking.propertyId, id));

  await db.delete(schema.property).where(eq(schema.property.id, id));

  try {
    await getStorage().delete(keys.map((row) => row.key));
  } catch (error) {
    // The rows are gone; a failure here only leaves orphan files.
    console.error("Could not delete the property's files", id, error);
  }
  return undefined;
}
