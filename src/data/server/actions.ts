"use server";

import { and, eq, sql } from "drizzle-orm";
import { refresh } from "next/cache";
import { v7 as uuidv7 } from "uuid";
import { z } from "zod";

import { getCurrentUser } from "@/auth/current-user";
import { db } from "@/db/client";
import { deleteOwnedProperties, insertSampleData } from "@/db/sample-data";
import * as schema from "@/db/schema";
import { bookingInputSchema, planBookingSave, type BookingSaveError } from "@/domain/booking-input";
import { findOverlap } from "@/domain/booking";
import {
  bookingColorSchema,
  documentTypeSchema,
  expenseInputSchema,
  type Booking,
  type Expense,
} from "@/domain/model";
import { can, type Action } from "@/domain/permissions";

import type { Result } from "../repository";
import { toBooking, toContact, toExpense } from "./mappers";
import { getMembership } from "./queries";

/**
 * Server side of the Repository. Every action re-validates its input, checks the caller's
 * role on the property with `can()`, and refreshes the current route afterwards.
 */

class ForbiddenError extends Error {
  constructor() {
    super("No tenés permiso para hacer esto en esta propiedad.");
  }
}

const uuid = z.uuid();

async function authorize(propertyId: string, action: Action) {
  const membership = await getMembership(propertyId);
  if (!membership || !can(membership.role, action)) throw new ForbiddenError();
  return membership;
}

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
  await authorize(propertyId, bookingId ? "booking:update" : "booking:create");
  const input = bookingInputSchema.parse(args.input);

  try {
    const result = await db.transaction(async (tx) => {
      // Serialize saves per property so codes and overlap checks don't race.
      await tx.execute(
        sql`select 1 from ${schema.property} where ${schema.property.id} = ${propertyId} for update`,
      );
      const [bookings, contacts] = await Promise.all([
        tx.query.booking.findMany({ where: (b, { eq }) => eq(b.propertyId, propertyId) }),
        tx.query.contact.findMany({ where: (c, { eq }) => eq(c.propertyId, propertyId) }),
      ]);
      const planned = planBookingSave({
        input,
        propertyId,
        bookingId,
        bookings: bookings.map(toBooking),
        contacts: contacts.map(toContact),
        newId: uuidv7,
        now: new Date(),
      });
      if (!planned.ok) return planned;

      const { booking, contact } = planned.plan;
      if (contact) {
        const { id, propertyId: _p, createdAt, ...fields } = contact;
        await tx
          .insert(schema.contact)
          .values({ id, propertyId, createdAt: new Date(createdAt), ...fields })
          .onConflictDoUpdate({ target: schema.contact.id, set: fields });
      }
      const { id, propertyId: _p, ...fields } = booking;
      await tx
        .insert(schema.booking)
        .values({ id, propertyId, ...fields })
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
  await db.delete(schema.booking).where(eq(schema.booking.id, bookingId));
  refresh();
}

const newDocumentsSchema = z
  .array(
    z.object({
      type: documentTypeSchema,
      fileName: z.string().trim().min(1).max(255),
      size: z
        .int()
        .min(0)
        .max(25 * 1_048_576),
    }),
  )
  .min(1)
  .max(20);

export async function addDocumentsAction(bookingId: string, files: unknown) {
  const propertyId = await propertyOfBooking(bookingId);
  await authorize(propertyId, "document:upload");
  const parsed = newDocumentsSchema.parse(files);
  // Metadata only until R2 lands (feat/documents).
  await db.insert(schema.bookingDocument).values(
    parsed.map((file) => {
      const id = uuidv7();
      return { id, bookingId, ...file, storageKey: `pending/${bookingId}/${id}` };
    }),
  );
  refresh();
}

export async function removeDocumentAction(documentId: string) {
  const doc = await db.query.bookingDocument.findFirst({
    columns: { bookingId: true },
    where: (d, { eq }) => eq(d.id, uuid.parse(documentId)),
  });
  if (!doc) throw new ForbiddenError();
  await authorize(await propertyOfBooking(doc.bookingId), "document:delete");
  await db.delete(schema.bookingDocument).where(eq(schema.bookingDocument.id, documentId));
  refresh();
}

export async function createExpenseAction(propertyId: string, input: unknown): Promise<Expense> {
  await authorize(uuid.parse(propertyId), "expense:create");
  const parsed = expenseInputSchema.parse(input);
  const [row] = await db
    .insert(schema.expense)
    .values({ propertyId, ...parsed })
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

/** Development only: replaces the current user's properties with the sample data. */
export async function resetSampleDataAction() {
  if (process.env.NODE_ENV === "production") throw new ForbiddenError();
  const user = await getCurrentUser();
  await db.transaction(async (tx) => {
    await deleteOwnedProperties(tx, user.id);
    await insertSampleData(tx, user.id);
  });
  refresh();
}
