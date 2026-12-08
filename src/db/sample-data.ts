import { inArray } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";

import * as seed from "@/data/seed";

import type { Tx } from "./client";
import * as schema from "./schema";

/** Inserts the spec §8 sample data (two properties) with fresh UUID v7 ids. */
export async function insertSampleData(tx: Tx, ownerUserId: string) {
  const ids = new Map<string, string>();
  const uuid = (seedId: string) => {
    let value = ids.get(seedId);
    if (!value) {
      value = uuidv7();
      ids.set(seedId, value);
    }
    return value;
  };

  await tx
    .insert(schema.property)
    .values(seed.seedProperties.map((p) => ({ ...p, id: uuid(p.id), addressBookId: ownerUserId })));
  await tx.insert(schema.member).values(
    seed.seedMembers.map((m) => ({
      ...m,
      userId: ownerUserId,
      propertyId: uuid(m.propertyId),
    })),
  );
  await tx.insert(schema.contact).values(
    seed.seedContacts.map((c) => ({
      ...c,
      id: uuid(c.id),
      addressBookId: ownerUserId,
      createdAt: new Date(c.createdAt),
    })),
  );
  await tx.insert(schema.booking).values(
    seed.seedBookings.map((b) => ({
      ...b,
      id: uuid(b.id),
      propertyId: uuid(b.propertyId),
      contactId: b.contactId ? uuid(b.contactId) : null,
    })),
  );
  await tx.insert(schema.bookingDocument).values(
    seed.seedDocuments.map((d) => ({
      ...d,
      id: uuid(d.id),
      bookingId: uuid(d.bookingId),
      uploadedAt: new Date(d.uploadedAt),
    })),
  );
  await tx
    .insert(schema.bookingPayment)
    .values(seed.seedPayments.map((p) => ({ ...p, id: uuid(p.id), bookingId: uuid(p.bookingId) })));
  await tx
    .insert(schema.expense)
    .values(
      seed.seedExpenses.map((e) => ({ ...e, id: uuid(e.id), propertyId: uuid(e.propertyId) })),
    );
}

/** Deletes the sample properties (by slug), cascading to all their rows. */
export async function deleteSampleProperties(tx: Tx) {
  await tx.delete(schema.property).where(
    inArray(
      schema.property.slug,
      seed.seedProperties.map((p) => p.slug),
    ),
  );
}
