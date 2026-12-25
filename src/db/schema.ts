import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  foreignKey,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

import { BOOKING_COLOR_IDS } from "@/domain/colors";
import {
  ACCEPTED_DOCUMENT_MIME_TYPES,
  BOOKING_STATUSES,
  DOCUMENT_TYPES,
  EXPENSE_CATEGORIES,
} from "@/domain/model";
import { MEMBER_ROLES } from "@/domain/permissions";
import { CURRENCIES, GUEST_LIMIT } from "@/domain/property-settings";

import { user } from "./auth-schema";

export * from "./auth-schema";

/**
 * Domain tables. Every row hangs from a property, so isolation is a `property_id` filter.
 * Users and sessions are better-auth's (`auth-schema.ts`).
 */

export const bookingStatus = pgEnum("booking_status", BOOKING_STATUSES);
export const bookingColor = pgEnum("booking_color", BOOKING_COLOR_IDS);
export const documentType = pgEnum("document_type", DOCUMENT_TYPES);
export const expenseCategory = pgEnum("expense_category", EXPENSE_CATEGORIES);
export const memberRole = pgEnum("member_role", MEMBER_ROLES);
export const currency = pgEnum("currency", CURRENCIES);

const id = () =>
  uuid("id")
    .primaryKey()
    .default(sql`uuidv7()`);
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const plainDate = (name: string) => date(name, { mode: "string" });

/**
 * A contact agenda. A person's own one is shared by the properties they create, so a guest of
 * one house can book another. One without an owner belongs to a single property: the agenda it
 * got when the person whose agenda it used left (see db/address-book.ts).
 */
export const addressBook = pgTable("address_book", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id")
    .unique()
    .references(() => user.id, { onDelete: "restrict" }),
  createdAt: createdAt(),
});

export const property = pgTable(
  "property",
  {
    id: id(),
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    description: text("description"),
    /** Optional photo (see domain/property-photo.ts); a new id per upload keeps caches honest. */
    photoId: uuid("photo_id"),
    /** How amounts are shown; they're never converted (see domain/property-settings.ts). */
    currency: currency("currency").notNull().default("ARS"),
    checkInTime: text("check_in_time").notNull().default("15:00"),
    checkOutTime: text("check_out_time").notNull().default("10:00"),
    maxGuests: integer("max_guests").notNull().default(8),
    suggestedNightlyRate: integer("suggested_nightly_rate"),
    /** Season window as month numbers 1-12; it may wrap the year (11 → 3). */
    seasonStartMonth: integer("season_start_month").notNull().default(11),
    seasonEndMonth: integer("season_end_month").notNull().default(3),
    /** The agenda its guests are in: its creator's, or its own one since they left. */
    addressBookId: text("address_book_id")
      .notNull()
      .references(() => addressBook.id, { onDelete: "restrict" }),
    createdAt: createdAt(),
  },
  (t) => [
    index().on(t.addressBookId),
    check(
      "property_times",
      sql`${t.checkInTime} ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' and ${t.checkOutTime} ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`,
    ),
    check("property_max_guests", sql`${t.maxGuests} between 1 and ${sql.raw(String(GUEST_LIMIT))}`),
    check(
      "property_season",
      sql`${t.seasonStartMonth} between 1 and 12 and ${t.seasonEndMonth} between 1 and 12`,
    ),
    check(
      "property_suggested_rate",
      sql`${t.suggestedNightlyRate} is null or ${t.suggestedNightlyRate} >= 0`,
    ),
  ],
);

export const member = pgTable(
  "member",
  {
    propertyId: uuid("property_id")
      .notNull()
      .references(() => property.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    role: memberRole("role").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.propertyId, t.userId] }), index().on(t.userId)],
);

export const contact = pgTable(
  "contact",
  {
    id: id(),
    /** The agenda this guest belongs to. */
    addressBookId: text("address_book_id")
      .notNull()
      .references(() => addressBook.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    phone: text("phone"),
    email: text("email"),
    city: text("city"),
    createdAt: createdAt(),
  },
  (t) => [
    // Names identify returning guests: unique per agenda, case-insensitively.
    uniqueIndex("contact_address_book_name_unique").on(t.addressBookId, sql`lower(${t.name})`),
  ],
);

export const booking = pgTable(
  "booking",
  {
    id: id(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => property.id, { onDelete: "cascade" }),
    code: text("code"),
    contactId: uuid("contact_id"),
    checkIn: plainDate("check_in").notNull(),
    checkOut: plainDate("check_out").notNull(),
    guests: integer("guests").notNull(),
    status: bookingStatus("status").notNull(),
    nightlyRate: integer("nightly_rate").notNull().default(0),
    customTotal: integer("custom_total"),
    deposit: integer("deposit").notNull().default(0),
    color: bookingColor("color").notNull().default("sea"),
    notes: text("notes"),
    createdAt: createdAt(),
    /** Who created it (null for records from before 2026-12-16). */
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [
    foreignKey({ columns: [t.contactId], foreignColumns: [contact.id] }).onDelete("restrict"),
    index().on(t.propertyId, t.checkIn),
    uniqueIndex("booking_property_code_unique").on(t.propertyId, t.code),
    check("booking_dates", sql`${t.checkOut} > ${t.checkIn}`),
    // The upper bound per property is checked by the app (property.max_guests).
    check("booking_guests", sql`${t.guests} between 1 and ${sql.raw(String(GUEST_LIMIT))}`),
    check(
      "booking_owner_use_has_no_contact",
      sql`(${t.status} = 'owner_use') = (${t.contactId} is null)`,
    ),
    check(
      "booking_amounts",
      sql`${t.nightlyRate} >= 0 and ${t.deposit} >= 0 and coalesce(${t.customTotal}, 0) >= 0`,
    ),
  ],
);

export const bookingDocument = pgTable(
  "booking_document",
  {
    id: id(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => booking.id, { onDelete: "cascade" }),
    type: documentType("type").notNull(),
    fileName: text("file_name").notNull(),
    size: integer("size").notNull(),
    contentType: text("content_type", { enum: ACCEPTED_DOCUMENT_MIME_TYPES }).notNull(),
    storageKey: text("storage_key").notNull(),
    uploadedAt: timestamp("uploaded_at", { withTimezone: true }).notNull().defaultNow(),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [
    index().on(t.bookingId),
    check(
      "booking_document_content_type",
      sql`${t.contentType} in ('application/pdf', 'image/jpeg', 'image/png')`,
    ),
  ],
);

/** Balance payments (the deposit is implied by a confirmed booking; see domain/payments.ts). */
export const bookingPayment = pgTable(
  "booking_payment",
  {
    id: id(),
    bookingId: uuid("booking_id")
      .notNull()
      .references(() => booking.id, { onDelete: "cascade" }),
    amount: integer("amount").notNull(),
    paidOn: plainDate("paid_on").notNull(),
    createdAt: createdAt(),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [index().on(t.bookingId), check("booking_payment_amount", sql`${t.amount} > 0`)],
);

export const expense = pgTable(
  "expense",
  {
    id: id(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => property.id, { onDelete: "cascade" }),
    date: plainDate("date").notNull(),
    category: expenseCategory("category").notNull(),
    description: text("description").notNull(),
    amount: integer("amount").notNull().default(0),
    chargedToGuest: boolean("charged_to_guest").notNull().default(false),
    pending: boolean("pending").notNull().default(false),
    createdAt: createdAt(),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [index().on(t.propertyId, t.date), check("expense_amount", sql`${t.amount} >= 0`)],
);

/** Something arranged for a day at the house. It belongs to the day, not to a booking. */
export const houseEvent = pgTable(
  "house_event",
  {
    id: id(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => property.id, { onDelete: "cascade" }),
    date: plainDate("date").notNull(),
    /** "HH:MM". The form requires it; null only in test events from before it did. */
    time: text("time"),
    title: text("title").notNull(),
    notes: text("notes"),
    done: boolean("done").notNull().default(false),
    /** Set when it's expected to cost money. The estimate never counts in the finances. */
    expenseCategory: expenseCategory("expense_category"),
    estimatedAmount: integer("estimated_amount"),
    /** The expense it became; deleting that expense leaves the event waiting for one again. */
    expenseId: uuid("expense_id").references(() => expense.id, { onDelete: "set null" }),
    createdAt: createdAt(),
    createdBy: text("created_by").references(() => user.id, { onDelete: "set null" }),
  },
  (t) => [
    index().on(t.propertyId, t.date),
    index().on(t.expenseId),
    check("house_event_estimate", sql`${t.estimatedAmount} >= 0`),
    check("house_event_time", sql`${t.time} ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`),
  ],
);

/** Pending invitations to join a property. Accepting one creates the `member` row. */
export const invitation = pgTable(
  "invitation",
  {
    id: id(),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => property.id, { onDelete: "cascade" }),
    /** Stored lowercased. */
    email: text("email").notNull(),
    role: memberRole("role").notNull(),
    /**
     * Invitations sent together share a batch: one email, one link (`/invitacion/[batchId]`),
     * accepted once for every property in it.
     */
    batchId: uuid("batch_id").notNull(),
    invitedBy: text("invited_by")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("invitation_property_email_unique").on(t.propertyId, t.email),
    index().on(t.email),
    index().on(t.batchId),
    check("invitation_email_lowercase", sql`${t.email} = lower(${t.email})`),
  ],
);

/**
 * Usage counters for things that cost us something (outgoing email, password checks): one row
 * per key, a fixed window, bumped with a single atomic upsert (src/data/server/quota.ts).
 * Unlike rows the user can delete or rewrite, a counter can't be reset by cancelling.
 */
export const quota = pgTable("quota", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  windowStart: timestamp("window_start", { withTimezone: true }).notNull(),
});

export const invitationRelations = relations(invitation, ({ one }) => ({
  property: one(property, { fields: [invitation.propertyId], references: [property.id] }),
  inviter: one(user, { fields: [invitation.invitedBy], references: [user.id] }),
}));

export const memberRelations = relations(member, ({ one }) => ({
  user: one(user, { fields: [member.userId], references: [user.id] }),
  property: one(property, { fields: [member.propertyId], references: [property.id] }),
}));

export const propertyRelations = relations(property, ({ many }) => ({
  members: many(member),
  invitations: many(invitation),
}));

export const bookingDocumentRelations = relations(bookingDocument, ({ one }) => ({
  booking: one(booking, { fields: [bookingDocument.bookingId], references: [booking.id] }),
}));

export const bookingPaymentRelations = relations(bookingPayment, ({ one }) => ({
  booking: one(booking, { fields: [bookingPayment.bookingId], references: [booking.id] }),
}));
