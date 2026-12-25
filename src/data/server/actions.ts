"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { v7 as uuidv7 } from "uuid";
import { z } from "zod";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/auth/auth";
import { getCurrentUser } from "@/auth/current-user";
import { SAMPLE_ADMIN, SAMPLE_OWNER } from "@/data/seed-team";
import { lockAgenda } from "@/db/address-book";
import { db } from "@/db/client";
import { deleteSampleProperties, insertSampleData } from "@/db/sample-data";
import * as schema from "@/db/schema";
import { bookingInputSchema, planBookingSave, type BookingSaveError } from "@/domain/booking-input";
import { findOverlap } from "@/domain/booking";
import { contactInputSchema } from "@/domain/contact-input";
import { duplicateNameError } from "@/domain/contacts";
import {
  detectContentType,
  documentStorageKey,
  pendingUploadKey,
  MAX_DOCUMENTS_PER_UPLOAD,
  SNIFF_BYTES,
} from "@/domain/documents";
import { documentUploadSchema, documentUploadsSchema } from "@/domain/document-upload";
import {
  LIMIT_MESSAGE,
  MAX_DOCUMENTS_PER_DAY,
  MAX_PROPERTY_DOCUMENT_BYTES,
} from "@/domain/usage-limits";
import { getStorage } from "@/storage";
import {
  bookingColorSchema,
  expenseInputSchema,
  type Booking,
  type Contact,
  type Expense,
} from "@/domain/model";

import type { Result } from "../repository";
import { toBooking, toContact, toExpense } from "./mappers";
import { authorize, ForbiddenError } from "./authorize";
import { consumeQuota, DAY } from "./quota";

/**
 * Server side of the Repository. Every action re-validates its input, checks the caller's
 * role on the property with `can()`, and refreshes the current route afterwards.
 */

const uuid = z.uuid();

async function propertyOfBooking(bookingId: string) {
  const row = await db.query.booking.findFirst({
    columns: { propertyId: true },
    where: (b, { eq }) => eq(b.id, uuid.parse(bookingId)),
  });
  if (!row) throw new ForbiddenError();
  return row.propertyId;
}

async function propertyOfExpense(expenseId: string) {
  const row = await db.query.expense.findFirst({
    columns: { propertyId: true },
    where: (e, { eq }) => eq(e.id, uuid.parse(expenseId)),
  });
  if (!row) throw new ForbiddenError();
  return row.propertyId;
}

/** Postgres unique violation, e.g. two contacts with the same name in one agenda. */
function isUniqueViolation(error: unknown) {
  const cause = (error as { cause?: { code?: string } } | null)?.cause ?? error;
  return (cause as { code?: string } | null)?.code === "23505";
}

/** Postgres foreign key violation, e.g. a document for a booking deleted meanwhile. */
function isForeignKeyViolation(error: unknown) {
  const cause = (error as { cause?: { code?: string } } | null)?.cause ?? error;
  return (cause as { code?: string } | null)?.code === "23503";
}

/** Postgres exclusion violation: the `booking_no_overlap` constraint. */
function isOverlapViolation(error: unknown) {
  const cause = (error as { cause?: { code?: string } } | null)?.cause ?? error;
  return (cause as { code?: string } | null)?.code === "23P01";
}

export async function saveBookingAction(args: {
  propertyId: string;
  bookingId?: string;
  input: unknown;
}): Promise<Result<Booking, BookingSaveError>> {
  const propertyId = uuid.parse(args.propertyId);
  const bookingId = args.bookingId === undefined ? undefined : uuid.parse(args.bookingId);
  const { user } = await authorize(propertyId, bookingId ? "booking:update" : "booking:create");
  const input = bookingInputSchema.parse(args.input);

  try {
    const result = await db.transaction(async (tx) => {
      // Serialize saves per property so codes and overlap checks don't race.
      const [locked] = await tx
        .select({
          addressBookId: schema.property.addressBookId,
          maxGuests: schema.property.maxGuests,
        })
        .from(schema.property)
        .where(eq(schema.property.id, propertyId))
        .for("update");
      if (!locked) throw new ForbiddenError();
      const { addressBookId } = locked;
      // The agenda is shared across properties: serialize contact creation per agenda too,
      // so two houses saving the same new guest don't both insert it.
      await lockAgenda(tx, addressBookId);
      const [bookings, contacts] = await Promise.all([
        tx.query.booking.findMany({ where: (b, { eq }) => eq(b.propertyId, propertyId) }),
        tx.query.contact.findMany({ where: (c, { eq }) => eq(c.addressBookId, addressBookId) }),
      ]);
      const planned = planBookingSave({
        input,
        propertyId,
        addressBookId,
        bookingId,
        bookings: bookings.map(toBooking),
        contacts: contacts.map(toContact),
        newId: uuidv7,
        now: new Date(),
        maxGuests: locked.maxGuests,
      });
      if (!planned.ok) return planned;

      const { booking, contact } = planned.plan;
      if (contact) {
        const { id, addressBookId: _a, createdAt, ...fields } = contact;
        await tx
          .insert(schema.contact)
          .values({ id, addressBookId, createdAt: new Date(createdAt), ...fields })
          .onConflictDoUpdate({ target: schema.contact.id, set: fields });
      }
      const { id, propertyId: _p, ...fields } = booking;
      await tx
        .insert(schema.booking)
        // The author is set on insert only: editing someone else's booking keeps its author.
        .values({ id, propertyId, ...fields, createdBy: user.id })
        .onConflictDoUpdate({ target: schema.booking.id, set: fields });
      return { ok: true as const, value: booking };
    });
    if (!result.ok) return { ok: false, error: result.error };
    refresh();
    return { ok: true, value: result.value };
  } catch (error) {
    if (!isOverlapViolation(error)) throw error;
    // Lost a race with a concurrent save: report the booking it now overlaps.
    const bookings = await db.query.booking.findMany({
      where: (b, { eq }) => eq(b.propertyId, propertyId),
    });
    const clash = findOverlap({ id: bookingId, ...input }, bookings.map(toBooking));
    if (!clash) throw error;
    return { ok: false, error: { kind: "overlap", with: clash } };
  }
}

export async function markDepositPaidAction(bookingId: string) {
  const propertyId = await propertyOfBooking(bookingId);
  await authorize(propertyId, "booking:update");
  await db
    .update(schema.booking)
    .set({ status: "confirmed" })
    .where(and(eq(schema.booking.id, bookingId), eq(schema.booking.status, "deposit_pending")));
  refresh();
}

export async function setBookingColorAction(bookingId: string, color: unknown) {
  const propertyId = await propertyOfBooking(bookingId);
  await authorize(propertyId, "booking:update");
  await db
    .update(schema.booking)
    .set({ color: bookingColorSchema.parse(color) })
    .where(eq(schema.booking.id, bookingId));
  refresh();
}

export async function deleteBookingAction(bookingId: string) {
  const propertyId = await propertyOfBooking(bookingId);
  await authorize(propertyId, "booking:delete");
  await db.transaction(async (tx) => {
    // Files go first: if storage fails, the booking stays and can be deleted again, instead of
    // leaving a guest's ID stored with nothing pointing to it. The lock makes an upload being
    // confirmed wait, and then fail because the booking is gone.
    await tx
      .select({ id: schema.booking.id })
      .from(schema.booking)
      .where(eq(schema.booking.id, bookingId))
      .for("update");
    const docs = await tx
      .select({ key: schema.bookingDocument.storageKey })
      .from(schema.bookingDocument)
      .where(eq(schema.bookingDocument.bookingId, bookingId));
    await getStorage().delete(docs.map((d) => d.key));
    await tx.delete(schema.booking).where(eq(schema.booking.id, bookingId)); // cascades to rows
  });
  refresh();
}

/**
 * Edits a guest in the property's agenda. The agenda is shared across the owner's houses, so
 * the change shows everywhere; bookings keep pointing at the same contact.
 */
export async function updateContactAction(
  propertyId: string,
  contactId: string,
  input: unknown,
): Promise<Result<Contact, string>> {
  const pid = uuid.parse(propertyId);
  const cid = uuid.parse(contactId);
  await authorize(pid, "contact:update");
  const parsed = contactInputSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Revisá los datos." };
  }
  const fields = parsed.data;

  try {
    const result = await db.transaction(async (tx) => {
      const property = await tx.query.property.findFirst({
        columns: { addressBookId: true },
        where: (p, { eq }) => eq(p.id, pid),
      });
      if (!property) throw new ForbiddenError();
      const { addressBookId } = property;
      // Same lock as booking saves, which create contacts by name in this agenda.
      await lockAgenda(tx, addressBookId);
      const contacts = await tx.query.contact.findMany({
        columns: { id: true, name: true },
        where: (c, { eq }) => eq(c.addressBookId, addressBookId),
      });
      if (!contacts.some((c) => c.id === cid)) throw new ForbiddenError();
      const duplicate = duplicateNameError(contacts, cid, fields.name);
      if (duplicate) return { ok: false as const, error: duplicate };

      const [row] = await tx
        .update(schema.contact)
        .set(fields)
        .where(and(eq(schema.contact.id, cid), eq(schema.contact.addressBookId, addressBookId)))
        .returning();
      if (!row) throw new ForbiddenError();
      return { ok: true as const, value: toContact(row) };
    });
    if (result.ok) refresh();
    return result;
  } catch (error) {
    if (isUniqueViolation(error)) {
      return { ok: false, error: `Ya hay un contacto llamado ${fields.name}.` };
    }
    throw error;
  }
}

/** Cleans up files no row points to. A failure only leaves an orphan file. */
async function deleteStoredFiles(keys: string[]) {
  try {
    await getStorage().delete(keys);
  } catch (error) {
    console.error("Could not delete stored files", keys, error);
  }
}

export type PreparedUpload = {
  id: string;
  url: string;
  headers: Record<string, string>;
};

/**
 * Step 1 of an upload: validates what the browser declares and returns one signed PUT URL
 * per file. Nothing is saved until `confirmDocumentUploadsAction` checks the stored bytes.
 */
export async function prepareDocumentUploadsAction(
  bookingId: string,
  files: unknown,
): Promise<Result<PreparedUpload[], string>> {
  const propertyId = await propertyOfBooking(bookingId);
  const { user } = await authorize(propertyId, "document:upload");
  const parsed = documentUploadsSchema.safeParse(files);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Archivo inválido." };
  }
  // Parallel uploads can pass this check together; the daily limit bounds how far they go over.
  const [stored] = await db
    .select({ bytes: sql<string>`coalesce(sum(${schema.bookingDocument.size}), 0)` })
    .from(schema.bookingDocument)
    .innerJoin(schema.booking, eq(schema.booking.id, schema.bookingDocument.bookingId))
    .where(eq(schema.booking.propertyId, propertyId));
  const adding = parsed.data.reduce((total, file) => total + file.size, 0);
  if (Number(stored?.bytes ?? 0) + adding > MAX_PROPERTY_DOCUMENT_BYTES) {
    return { ok: false, error: LIMIT_MESSAGE.propertySpace };
  }
  const allowed = await consumeQuota(
    `document-upload:${user.id}`,
    MAX_DOCUMENTS_PER_DAY,
    DAY,
    parsed.data.length,
  );
  if (!allowed) return { ok: false, error: LIMIT_MESSAGE.documentsPerDay };

  const storage = getStorage();
  const prepared = await Promise.all(
    parsed.data.map(async (file) => {
      const id = uuidv7();
      const key = pendingUploadKey(propertyId, bookingId, id);
      return { id, ...(await storage.presignUpload(key, file)) };
    }),
  );
  return { ok: true, value: prepared };
}

const confirmedUploadsSchema = z
  .array(documentUploadSchema.extend({ id: uuid }))
  .min(1)
  .max(MAX_DOCUMENTS_PER_UPLOAD);

/**
 * Step 2: for each uploaded file, checks that the pending object exists, has the declared size
 * and really is a PDF/JPG/PNG (magic bytes), moves exactly that version to its final key and
 * saves the row. Files that fail are deleted.
 */
export async function confirmDocumentUploadsAction(
  bookingId: string,
  files: unknown,
): Promise<Result<{ saved: number }, string>> {
  const propertyId = await propertyOfBooking(bookingId);
  const { user } = await authorize(propertyId, "document:upload");
  const parsed = confirmedUploadsSchema.parse(files);
  const storage = getStorage();

  const checked = await Promise.all(
    parsed.map(async (file) => {
      // Keys are rebuilt from trusted ids, so a client can't claim someone else's object.
      const pendingKey = pendingUploadKey(propertyId, bookingId, file.id);
      const storageKey = documentStorageKey(propertyId, bookingId, file.id);
      const stored = await storage.inspect(pendingKey, SNIFF_BYTES);
      const valid =
        stored?.size === file.size &&
        detectContentType(stored.head) === file.contentType &&
        (await storage.move(pendingKey, storageKey, stored.etag));
      return { file, pendingKey, storageKey, stored, valid };
    }),
  );

  const invalid = checked.filter((c) => !c.valid);
  await deleteStoredFiles(invalid.filter((c) => c.stored !== null).map((c) => c.pendingKey));
  const valid = checked.filter((c) => c.valid);
  if (valid.length > 0) {
    const insert = db
      .insert(schema.bookingDocument)
      .values(
        valid.map(({ file, storageKey }) => ({
          id: file.id,
          bookingId,
          type: file.type,
          fileName: file.fileName,
          size: file.size,
          contentType: file.contentType,
          storageKey,
          createdBy: user.id,
        })),
      )
      .onConflictDoNothing();
    try {
      await insert;
    } catch (error) {
      if (!isForeignKeyViolation(error)) throw error;
      await deleteStoredFiles(valid.map((c) => c.storageKey));
      return { ok: false, error: "Esta reserva ya no existe." };
    }
    refresh();
  }
  if (invalid.length > 0) {
    const names = invalid.map((c) => c.file.fileName).join(", ");
    return {
      ok: false,
      error: `No se guardó ${names}: el contenido no es un PDF, JPG o PNG válido, o la subida no terminó.`,
    };
  }
  return { ok: true, value: { saved: valid.length } };
}

export async function removeDocumentAction(documentId: string) {
  const doc = await db.query.bookingDocument.findFirst({
    columns: { bookingId: true, storageKey: true },
    where: (d, { eq }) => eq(d.id, uuid.parse(documentId)),
  });
  if (!doc) throw new ForbiddenError();
  await authorize(await propertyOfBooking(doc.bookingId), "document:delete");
  // The file first: if storage fails, the document stays listed and can be removed again.
  await getStorage().delete([doc.storageKey]);
  await db.delete(schema.bookingDocument).where(eq(schema.bookingDocument.id, documentId));
  refresh();
}

export async function createExpenseAction(propertyId: string, input: unknown): Promise<Expense> {
  const { user } = await authorize(uuid.parse(propertyId), "expense:create");
  const parsed = expenseInputSchema.parse(input);
  const [row] = await db
    .insert(schema.expense)
    .values({ propertyId, ...parsed, createdBy: user.id })
    .returning();
  if (!row) throw new Error("No se pudo guardar el gasto.");
  refresh();
  return toExpense(row);
}

export async function toggleExpensePendingAction(expenseId: string) {
  await authorize(await propertyOfExpense(expenseId), "expense:update");
  await db
    .update(schema.expense)
    .set({ pending: sql`not ${schema.expense.pending}` })
    .where(eq(schema.expense.id, expenseId));
  refresh();
}

export async function deleteExpenseAction(expenseId: string) {
  await authorize(await propertyOfExpense(expenseId), "expense:delete");
  await db.delete(schema.expense).where(eq(schema.expense.id, expenseId));
  refresh();
}

/** Development only: (re)loads the sample properties, owned by the signed-in user. */
export async function resetSampleDataAction() {
  if (process.env.NODE_ENV === "production") throw new ForbiddenError();
  const user = await getCurrentUser();
  // The sample people never own the sample: it's loaded for your own account.
  if (user.id === SAMPLE_ADMIN.id || user.id === SAMPLE_OWNER.id) throw new ForbiddenError();
  await db.transaction(async (tx) => {
    await deleteSampleProperties(tx, user.id);
    await insertSampleData(tx, user.id);
  });
  refresh();
}

/**
 * Development only: switches the session to Lucas, the sample admin of a single property,
 * to see the app as he does. The password stays on the server.
 */
export async function signInAsSampleAdminAction() {
  if (process.env.NODE_ENV === "production") throw new ForbiddenError();
  const requestHeaders = await headers();
  await auth.api.signOut({ headers: requestHeaders }).catch(() => undefined);
  await auth.api.signInEmail({
    body: { email: SAMPLE_ADMIN.email, password: SAMPLE_ADMIN.password },
    headers: requestHeaders,
  });
  redirect("/propiedades");
}
