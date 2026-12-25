import "server-only";

import { and, asc, eq, inArray, isNotNull } from "drizzle-orm";

import { getCurrentUser } from "@/auth/current-user";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import type { CurrentUser } from "@/auth/current-user";
import type { PropertySummary, PropertyView } from "@/data/types";
import { deactivationBlockers } from "@/domain/account";
import type { Booking } from "@/domain/model";
import { can, type MemberRole } from "@/domain/permissions";
import { propertyOutlook } from "@/domain/property-outlook";
import type { RecordOrigin } from "@/domain/record-origin";
import { todayInArgentina } from "@/lib/dates";

import {
  toBooking,
  toContact,
  toDocument,
  toExpense,
  toHouseEvent,
  toPayment,
  toProperty,
} from "./mappers";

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
    .select({
      property: schema.property,
      role: schema.member.role,
      agendaOwnerId: schema.addressBook.ownerId,
    })
    .from(schema.property)
    .innerJoin(schema.member, eq(schema.member.propertyId, schema.property.id))
    .innerJoin(schema.addressBook, eq(schema.addressBook.id, schema.property.addressBookId))
    .where(and(eq(schema.property.slug, slug), eq(schema.member.userId, user.id)))
    .limit(1);
  const found = row[0];
  if (!found) return null;

  const propertyId = found.property.id;
  const [properties, bookings, contacts, expenses, events, guestStays] = await Promise.all([
    db
      .select({
        id: schema.property.id,
        slug: schema.property.slug,
        name: schema.property.name,
        description: schema.property.description,
        photoId: schema.property.photoId,
        seasonStartMonth: schema.property.seasonStartMonth,
        seasonEndMonth: schema.property.seasonEndMonth,
        role: schema.member.role,
      })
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
    db.query.houseEvent.findMany({ where: (e, { eq }) => eq(e.propertyId, propertyId) }),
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

  const created = [
    ...bookings.map((r) => ({ id: r.id, by: r.createdBy, at: r.createdAt })),
    ...expenses.map((r) => ({ id: r.id, by: r.createdBy, at: r.createdAt })),
    ...events.map((r) => ({ id: r.id, by: r.createdBy, at: r.createdAt })),
    ...payments.map((r) => ({ id: r.id, by: r.createdBy, at: r.createdAt })),
    ...documents.map((r) => ({ id: r.id, by: r.createdBy, at: r.uploadedAt })),
  ];
  const origins = await recordOrigins(created);

  return {
    user,
    properties,
    property: toProperty(found.property),
    role: found.role,
    ownAgenda: found.agendaOwnerId === null,
    today: todayInArgentina(),
    data: {
      bookings: bookings.map(toBooking),
      contacts: contacts.map(toContact),
      expenses: expenses.map(toExpense),
      events: events.map(toHouseEvent),
      documents: documents.map(toDocument),
      payments: payments.map(toPayment),
      guestStays: guestStays.map((row) => ({
        ...toBooking(row.booking),
        property: { slug: row.propertySlug, name: row.propertyName },
      })),
      origins,
    },
  };
}

/**
 * Who created each record, and when. Names come from `user`, not `member`, so a removed
 * member's records keep showing who loaded them.
 */
async function recordOrigins(
  records: { id: string; by: string | null; at: Date }[],
): Promise<Record<string, RecordOrigin>> {
  const authorIds = [...new Set(records.flatMap((r) => (r.by ? [r.by] : [])))];
  const authors = authorIds.length
    ? await db.query.user.findMany({
        columns: { id: true, name: true },
        where: (u) => inArray(u.id, authorIds),
      })
    : [];
  const names = new Map(authors.map((a) => [a.id, a.name]));
  return Object.fromEntries(
    records.map((r) => [
      r.id,
      {
        authorId: r.by,
        authorName: r.by ? (names.get(r.by) ?? null) : null,
        createdAt: r.at.toISOString(),
      },
    ]),
  );
}

/** Properties the current user belongs to, each with its outlook (today, next, coming nights). */
export async function listMyProperties(): Promise<PropertySummary[]> {
  const user = await getCurrentUser();
  const today = todayInArgentina();
  const rows = await db
    .select({ property: schema.property, role: schema.member.role })
    .from(schema.property)
    .innerJoin(schema.member, eq(schema.member.propertyId, schema.property.id))
    .where(eq(schema.member.userId, user.id))
    .orderBy(asc(schema.property.name));
  if (rows.length === 0) return [];

  const propertyIds = rows.map((r) => r.property.id);
  const bookingRows = await db
    .select({ booking: schema.booking, guest: schema.contact.name })
    .from(schema.booking)
    .leftJoin(schema.contact, eq(schema.contact.id, schema.booking.contactId))
    .where(inArray(schema.booking.propertyId, propertyIds));
  const bookingIds = bookingRows.map((r) => r.booking.id);
  const payments = bookingIds.length
    ? (
        await db.query.bookingPayment.findMany({
          where: (p) => inArray(p.bookingId, bookingIds),
        })
      ).map(toPayment)
    : [];

  const guestById = new Map(bookingRows.map((r) => [r.booking.id, r.guest ?? "Uso propio"]));
  const stay = (booking: Booking | null) =>
    booking
      ? {
          guest: guestById.get(booking.id) ?? "—",
          checkIn: booking.checkIn,
          checkOut: booking.checkOut,
          ownerUse: booking.status === "owner_use",
        }
      : null;

  return rows.map(({ property, role }) => {
    const bookings = bookingRows
      .filter((r) => r.booking.propertyId === property.id)
      .map((r) => toBooking(r.booking));
    const outlook = propertyOutlook(bookings, payments, today);
    return {
      ...toProperty(property),
      role,
      tonight: stay(outlook.tonight),
      nextArrival: stay(outlook.nextArrival),
      nights: outlook.nights,
      occupancy: outlook.occupancy,
      upcomingStays: outlook.upcomingStays,
      // Money is owner-only (finance:view).
      receivable: can(role, "finance:view") ? outlook.receivable : null,
    };
  });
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

/** Whether the user owns any property, i.e. has a team to manage. */
export async function managesAnyProperty(): Promise<boolean> {
  const user = await getCurrentUser();
  const owned = await db.query.member.findFirst({
    columns: { propertyId: true },
    where: (m, { and, eq }) => and(eq(m.userId, user.id), eq(m.role, "owner")),
  });
  return owned !== undefined;
}

export type AccountView = {
  user: CurrentUser;
  /** False for Google-only accounts: there's no password to change. */
  hasPassword: boolean;
  /** Properties that keep the account from being deactivated (see domain/account.ts). */
  blockers: string[];
};

/** What the account screen needs: who you are, how you sign in, what deactivating affects. */
export async function loadAccountView(): Promise<AccountView> {
  const user = await getCurrentUser();
  const [credential, owned] = await Promise.all([
    db.query.account.findFirst({
      columns: { id: true },
      where: (a, { and, eq }) => and(eq(a.userId, user.id), eq(a.providerId, "credential")),
    }),
    db.query.member.findMany({
      columns: { propertyId: true },
      where: (m, { and, eq }) => and(eq(m.userId, user.id), eq(m.role, "owner")),
      with: {
        property: { columns: { name: true }, with: { members: { columns: { role: true } } } },
      },
    }),
  ]);
  return {
    user,
    hasPassword: credential !== undefined,
    blockers: deactivationBlockers(
      owned.map(({ property }) => ({
        name: property.name,
        owners: property.members.filter((m) => m.role === "owner").length,
        members: property.members.length,
      })),
    ),
  };
}
