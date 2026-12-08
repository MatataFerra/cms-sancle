import "server-only";

import { and, asc, count, eq, gt, inArray, ne } from "drizzle-orm";

import { getCurrentUser } from "@/auth/current-user";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import type { PropertySummary, PropertyView } from "@/data/types";
import { todayInArgentina } from "@/lib/dates";

import { toBooking, toContact, toDocument, toExpense, toProperty } from "./mappers";

/** The caller's role on a property, or null when they aren't a member. */
export async function getMembership(propertyId: string) {
  const user = await getCurrentUser();
  const member = await db.query.member.findFirst({
    where: (m, { and, eq }) => and(eq(m.propertyId, propertyId), eq(m.userId, user.id)),
  });
  return member ? { user, role: member.role } : null;
}

/** Property screen data, or null if the slug doesn't exist or the user isn't a member. */
export async function loadPropertyView(slug: string): Promise<PropertyView | null> {
  const user = await getCurrentUser();
  const row = await db
    .select({ property: schema.property, role: schema.member.role })
    .from(schema.property)
    .innerJoin(schema.member, eq(schema.member.propertyId, schema.property.id))
    .where(and(eq(schema.property.slug, slug), eq(schema.member.userId, user.id)))
    .limit(1);
  const found = row[0];
  if (!found) return null;

  const propertyId = found.property.id;
  const [bookings, contacts, expenses] = await Promise.all([
    db.query.booking.findMany({
      where: (b, { eq }) => eq(b.propertyId, propertyId),
      orderBy: (b) => asc(b.checkIn),
    }),
    db.query.contact.findMany({ where: (c, { eq }) => eq(c.propertyId, propertyId) }),
    db.query.expense.findMany({ where: (e, { eq }) => eq(e.propertyId, propertyId) }),
  ]);
  const documents = bookings.length
    ? await db.query.bookingDocument.findMany({
        where: (d) =>
          inArray(
            d.bookingId,
            bookings.map((b) => b.id),
          ),
        orderBy: (d) => asc(d.uploadedAt),
      })
    : [];

  return {
    property: toProperty(found.property),
    role: found.role,
    today: todayInArgentina(),
    data: {
      bookings: bookings.map(toBooking),
      contacts: contacts.map(toContact),
      expenses: expenses.map(toExpense),
      documents: documents.map(toDocument),
    },
  };
}

/** Properties the current user belongs to, with list counters. */
export async function listMyProperties(): Promise<PropertySummary[]> {
  const user = await getCurrentUser();
  const today = todayInArgentina();
  const rows = await db
    .select({ property: schema.property, role: schema.member.role })
    .from(schema.property)
    .innerJoin(schema.member, eq(schema.member.propertyId, schema.property.id))
    .where(eq(schema.member.userId, user.id))
    .orderBy(asc(schema.property.name));

  return Promise.all(
    rows.map(async ({ property, role }) => {
      const [stays, contacts] = await Promise.all([
        db
          .select({ n: count() })
          .from(schema.booking)
          .where(
            and(
              eq(schema.booking.propertyId, property.id),
              ne(schema.booking.status, "owner_use"),
              gt(schema.booking.checkOut, today),
            ),
          ),
        db
          .select({ n: count() })
          .from(schema.contact)
          .where(eq(schema.contact.propertyId, property.id)),
      ]);
      return {
        ...toProperty(property),
        role,
        upcomingStays: stays[0]?.n ?? 0,
        contacts: contacts[0]?.n ?? 0,
      };
    }),
  );
}
