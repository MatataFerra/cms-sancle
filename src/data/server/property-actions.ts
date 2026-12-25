"use server";

import { eq } from "drizzle-orm";
import { refresh } from "next/cache";
import { v7 as uuidv7 } from "uuid";
import { z } from "zod";

import { deleteOwnerlessAgenda } from "@/db/address-book";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { detectContentType, SNIFF_BYTES } from "@/domain/documents";
import { propertyInputSchema, propertySettingsSchema } from "@/domain/property";
import {
  PHOTO_CONTENT_TYPE,
  PHOTO_MAX_BYTES,
  pendingPhotoKey,
  photoStorageKey,
} from "@/domain/property-photo";
import { confirmsPropertyName } from "@/domain/property-delete";
import { LIMIT_MESSAGE, MAX_PHOTOS_PER_DAY } from "@/domain/usage-limits";
import { getStorage } from "@/storage";

import { authorize } from "./authorize";
import { consumeQuota, DAY } from "./quota";

const uuid = z.uuid();

/**
 * Renames a property or changes its description. The slug stays: links already shared keep
 * working. Returns an error message, or nothing when it's saved.
 */
export async function updatePropertyAction(
  propertyId: string,
  input: unknown,
): Promise<string | undefined> {
  const id = uuid.parse(propertyId);
  await authorize(id, "property:update");
  const parsed = propertyInputSchema.safeParse(input);
  if (!parsed.success) return parsed.error.issues[0]?.message ?? "Revisá los datos.";
  await db.update(schema.property).set(parsed.data).where(eq(schema.property.id, id));
  refresh();
  return undefined;
}

/**
 * Deletes a property for good: its bookings (with payments and documents), expenses, members
 * and invitations go with it (foreign keys cascade). Guests in a person's agenda stay, since
 * other properties share it; an agenda of this property alone goes too. Stored files go first:
 * if storage fails nothing else is deleted, so it can be tried again.
 * Returns an error message, or nothing when it's gone (the client then leaves the page).
 */
export async function deletePropertyAction(
  propertyId: string,
  typedName: string,
): Promise<string | undefined> {
  const id = uuid.parse(propertyId);
  await authorize(id, "property:delete");

  const property = await db.query.property.findFirst({
    columns: { name: true, addressBookId: true },
    where: (p, { eq }) => eq(p.id, id),
  });
  if (!property) return "Esta propiedad ya no existe.";
  if (!confirmsPropertyName(z.string().parse(typedName), property.name)) {
    return "El nombre no coincide.";
  }

  await db.transaction(async (tx) => {
    // Locking the property and its bookings makes uploads being confirmed wait, and then fail.
    const [locked] = await tx
      .select({ photoId: schema.property.photoId })
      .from(schema.property)
      .where(eq(schema.property.id, id))
      .for("update");
    await tx
      .select({ id: schema.booking.id })
      .from(schema.booking)
      .where(eq(schema.booking.propertyId, id))
      .for("update");
    const documents = await tx
      .select({ key: schema.bookingDocument.storageKey })
      .from(schema.bookingDocument)
      .innerJoin(schema.booking, eq(schema.booking.id, schema.bookingDocument.bookingId))
      .where(eq(schema.booking.propertyId, id));
    await getStorage().delete([
      ...documents.map((row) => row.key),
      ...(locked?.photoId ? [photoStorageKey(id, locked.photoId)] : []),
    ]);
    await tx.delete(schema.property).where(eq(schema.property.id, id));
    await deleteOwnerlessAgenda(tx, property.addressBookId);
  });
  return undefined;
}

/**
 * Currency, check-in/out times, guest limit and suggested rate. Changing the currency only
 * changes how amounts are shown: nothing is converted.
 */
export async function updatePropertySettingsAction(
  propertyId: string,
  input: unknown,
): Promise<string | undefined> {
  const id = uuid.parse(propertyId);
  await authorize(id, "property:update");
  // Each settings card sends only its own fields, so saving one never resets another.
  const parsed = propertySettingsSchema.partial().safeParse(input);
  if (!parsed.success) return parsed.error.issues[0]?.message ?? "Revisá los datos.";
  if (Object.keys(parsed.data).length === 0) return undefined;
  await db.update(schema.property).set(parsed.data).where(eq(schema.property.id, id));
  refresh();
  return undefined;
}

const photoSizeSchema = z.int().positive().max(PHOTO_MAX_BYTES);

/**
 * Step 1 of a photo upload: a signed PUT for an already shrunk JPEG. Nothing changes until
 * `confirmPropertyPhotoAction` checks what was stored.
 */
export async function preparePropertyPhotoAction(
  propertyId: string,
  size: number,
): Promise<
  | { ok: true; id: string; url: string; headers: Record<string, string> }
  | { ok: false; error: string }
> {
  const id = uuid.parse(propertyId);
  const { user } = await authorize(id, "property:update");
  if (!photoSizeSchema.safeParse(size).success) {
    return { ok: false, error: "La foto es muy pesada. Probá con otra." };
  }
  if (!(await consumeQuota(`photo-upload:${user.id}`, MAX_PHOTOS_PER_DAY, DAY))) {
    return { ok: false, error: LIMIT_MESSAGE.photosPerDay };
  }
  const photoId = uuidv7();
  const upload = await getStorage().presignUpload(pendingPhotoKey(id, photoId), {
    contentType: PHOTO_CONTENT_TYPE,
    size,
  });
  return { ok: true, id: photoId, ...upload };
}

/**
 * Step 2: checks that the pending object is a JPEG of the declared size, moves it to its final
 * key and points the property at it. The previous photo is deleted.
 */
export async function confirmPropertyPhotoAction(
  propertyId: string,
  photoId: string,
  size: number,
): Promise<string | undefined> {
  const id = uuid.parse(propertyId);
  await authorize(id, "property:update");
  const newId = uuid.parse(photoId);
  const storage = getStorage();
  // Keys are rebuilt from trusted ids, so a client can't claim someone else's object.
  const pendingKey = pendingPhotoKey(id, newId);
  const stored = await storage.inspect(pendingKey, SNIFF_BYTES);
  const valid =
    stored?.size === size &&
    detectContentType(stored.head) === PHOTO_CONTENT_TYPE &&
    (await storage.move(pendingKey, photoStorageKey(id, newId), stored.etag));
  if (!valid) {
    if (stored) await deleteQuietly([pendingKey]);
    return "No pudimos guardar la foto. Probá de nuevo.";
  }

  const [previous] = await db
    .select({ photoId: schema.property.photoId })
    .from(schema.property)
    .where(eq(schema.property.id, id));
  await db.update(schema.property).set({ photoId: newId }).where(eq(schema.property.id, id));
  if (previous?.photoId) await deleteQuietly([photoStorageKey(id, previous.photoId)]);
  refresh();
  return undefined;
}

export async function removePropertyPhotoAction(propertyId: string) {
  const id = uuid.parse(propertyId);
  await authorize(id, "property:update");
  const [previous] = await db
    .select({ photoId: schema.property.photoId })
    .from(schema.property)
    .where(eq(schema.property.id, id));
  await db.update(schema.property).set({ photoId: null }).where(eq(schema.property.id, id));
  if (previous?.photoId) await deleteQuietly([photoStorageKey(id, previous.photoId)]);
  refresh();
}

/** Removes stored files after their rows changed. A failure only leaves an orphan file. */
async function deleteQuietly(keys: string[]) {
  try {
    await getStorage().delete(keys);
  } catch (error) {
    console.error("Could not delete stored files", keys, error);
  }
}
