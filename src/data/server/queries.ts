import "server-only";

import { and, asc, count, eq, gt, inArray, isNotNull, ne } from "drizzle-orm";

import { getCurrentUser } from "@/auth/current-user";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import type { PropertySummary, PropertyView } from "@/data/types";
import { can, type MemberRole } from "@/domain/permissions";
import { todayInArgentina } from "@/lib/dates";

import { toBooking, toContact, toDocument, toExpense, toPayment, toProperty } from "./mappers";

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
  const [properties, bookings, contacts, expenses, guestStays] = await Promise.all([
    db
      .select({ slug: schema.property.slug, name: schema.property.name, role: schema.member.role })
      .from(schema.property)
      .innerJoin(schema.member, eq(schema.member.propertyId, schema.property.id))
      .where(eq(schema.member.userId, user.id))
      .orderBy(asc(schema.property.name)),
    db.query.booking.findMany({
      where: (b, { eq }) => eq(b.propertyId, propertyId),
      orderBy: (b) => asc(b.checkIn),
    }),
    db.query.contact.findMany({
      where: (c, { eq }) => eq(c.addressBookId, found.property.addressBookId),
    }),
    db.query.expense.findMany({ where: (e, { eq }) => eq(e.propertyId, propertyId) }),
    // Guest stays in every property of this agenda that the user can see (contact history).
    db
      .select({
        booking: schema.booking,
        propertySlug: schema.property.slug,
        propertyName: schema.property.name,
      })
      .from(schema.booking)
      .innerJoin(schema.property, eq(schema.property.id, schema.booking.propertyId))
      .innerJoin(
        schema.member,
        and(eq(schema.member.propertyId, schema.property.id), eq(schema.member.userId, user.id)),
      )
      .where(
        and(
          eq(schema.property.addressBookId, found.property.addressBookId),
          isNotNull(schema.booking.contactId),
        ),
      )
      .orderBy(asc(schema.booking.checkIn)),
  ]);
  const bookingIds = bookings.map((b) => b.id);
  const [documents, payments] = bookingIds.length
    ? await Promise.all([
        db.query.bookingDocument.findMany({
          where: (d) => inArray(d.bookingId, bookingIds),
          orderBy: (d) => asc(d.uploadedAt),
        }),
        db.query.bookingPayment.findMany({
          where: (p) => inArray(p.bookingId, bookingIds),
          orderBy: (p) => asc(p.paidOn),
        }),
      ])
    : [[], []];

  return {
    user,
    properties,
    property: toProperty(found.property),
    role: found.role,
    today: todayInArgentina(),
    data: {
      bookings: bookings.map(toBooking),
      contacts: contacts.map(toContact),
      expenses: expenses.map(toExpense),
      documents: documents.map(toDocument),
      payments: payments.map(toPayment),
      guestStays: guestStays.map((row) => ({
        ...toBooking(row.booking),
        property: { slug: row.propertySlug, name: row.propertyName },
      })),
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
          .where(eq(schema.contact.addressBookId, property.addressBookId)),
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

export type MembersView = {
  currentUserId: string;
  members: { userId: string; name: string; email: string; role: MemberRole }[];
  invitations: {
    id: string;
    email: string;
    role: MemberRole;
    expiresAt: string;
    expired: boolean;
  }[];
};

/** Members and pending invitations of a property. Null unless the user may manage members. */
export async function loadMembers(slug: string): Promise<MembersView | null> {
  const user = await getCurrentUser();
  const property = await db.query.property.findFirst({
    columns: { id: true },
    where: (p, { eq }) => eq(p.slug, slug),
  });
  if (!property) return null;
  const membership = await getMembership(property.id);
  if (!membership || !can(membership.role, "member:manage")) return null;

  const [members, invitations] = await Promise.all([
    db
      .select({
        userId: schema.member.userId,
        role: schema.member.role,
        name: schema.user.name,
        email: schema.user.email,
      })
      .from(schema.member)
      .innerJoin(schema.user, eq(schema.user.id, schema.member.userId))
      .where(eq(schema.member.propertyId, property.id))
      .orderBy(asc(schema.member.createdAt)),
    db.query.invitation.findMany({
      where: (i, { eq }) => eq(i.propertyId, property.id),
      orderBy: (i) => asc(i.createdAt),
    }),
  ]);
  const now = Date.now();
  return {
    currentUserId: user.id,
    members,
    invitations: invitations.map((i) => ({
      id: i.id,
      email: i.email,
      role: i.role,
      expiresAt: i.expiresAt.toISOString(),
      expired: i.expiresAt.getTime() <= now,
    })),
  };
}
