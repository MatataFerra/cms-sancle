import { and, eq, inArray, notExists } from "drizzle-orm";
import { v7 as uuidv7 } from "uuid";

import { hashPassword } from "better-auth/crypto";

import * as seed from "@/data/seed";
import * as team from "@/data/seed-team";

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
  await insertTeamSample(tx, ownerUserId, uuid);
}

/**
 * The team sample (seed-team.ts): Rocío's cabin that you administer, and Lucas, who
 * administers only your Dúplex and can sign in. Development data only.
 */
async function insertTeamSample(tx: Tx, ownerUserId: string, uuid: (seedId: string) => string) {
  if (process.env.NODE_ENV === "production") throw new Error("Sample users are dev-only.");
  const { SAMPLE_ADMIN, SAMPLE_OWNER } = team;
  await tx
    .insert(schema.user)
    .values([
      {
        id: SAMPLE_OWNER.id,
        name: SAMPLE_OWNER.name,
        email: SAMPLE_OWNER.email,
        emailVerified: true,
      },
      {
        id: SAMPLE_ADMIN.id,
        name: SAMPLE_ADMIN.name,
        email: SAMPLE_ADMIN.email,
        emailVerified: true,
      },
    ])
    .onConflictDoNothing();
  await tx
    .insert(schema.account)
    .values({
      id: `${SAMPLE_ADMIN.id}-credential`,
      accountId: SAMPLE_ADMIN.id,
      providerId: "credential",
      userId: SAMPLE_ADMIN.id,
      password: await hashPassword(SAMPLE_ADMIN.password),
    })
    .onConflictDoNothing();

  const property = team.adminProperty;
  await tx.insert(schema.property).values({ ...property, id: uuid(property.id) });
  await tx.insert(schema.member).values(
    team.teamMembers.map((m) => ({
      propertyId: uuid(m.propertyId),
      userId: m.userId === "you" ? ownerUserId : m.userId,
      role: m.role,
    })),
  );
  await tx
    .insert(schema.contact)
    .values(
      team.adminContacts.map((c) => ({ ...c, id: uuid(c.id), createdAt: new Date(c.createdAt) })),
    );
  await tx.insert(schema.booking).values(
    team.adminBookings.map((b) => ({
      ...b,
      id: uuid(b.id),
      propertyId: uuid(b.propertyId),
      contactId: b.contactId ? uuid(b.contactId) : null,
    })),
  );
  await tx
    .insert(schema.bookingPayment)
    .values(
      team.adminPayments.map((p) => ({ ...p, id: uuid(p.id), bookingId: uuid(p.bookingId) })),
    );
  await tx
    .insert(schema.expense)
    .values(
      team.adminExpenses.map((e) => ({ ...e, id: uuid(e.id), propertyId: uuid(e.propertyId) })),
    );
}

/**
 * Deletes the sample properties (by slug), cascading to their bookings, expenses and members,
 * then the sample guests left in the agendas: contacts live in the owner's agenda, not in a
 * property, so they'd otherwise clash with the next load.
 */
export async function deleteSampleProperties(tx: Tx, ownerUserId: string) {
  await tx
    .delete(schema.property)
    .where(
      inArray(schema.property.slug, [
        ...seed.seedProperties.map((p) => p.slug),
        team.adminProperty.slug,
      ]),
    );
  await tx.delete(schema.contact).where(eq(schema.contact.addressBookId, team.SAMPLE_OWNER.id));
  await tx.delete(schema.contact).where(
    and(
      eq(schema.contact.addressBookId, ownerUserId),
      inArray(
        schema.contact.name,
        seed.seedContacts.map((c) => c.name),
      ),
      notExists(
        tx
          .select({ id: schema.booking.id })
          .from(schema.booking)
          .where(eq(schema.booking.contactId, schema.contact.id)),
      ),
    ),
  );
}
