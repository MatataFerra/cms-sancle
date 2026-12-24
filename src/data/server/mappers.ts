import "server-only";

import type * as schema from "@/db/schema";
import type {
  Booking,
  BookingDocument,
  Contact,
  Expense,
  HouseEvent,
  Payment,
  Property,
} from "@/domain/model";
import type { PlainDate } from "@/lib/dates";

/** Database rows → domain types (dates as plain strings, timestamps as ISO). */

export const toProperty = (row: typeof schema.property.$inferSelect): Property => ({
  id: row.id,
  slug: row.slug,
  name: row.name,
  description: row.description,
  addressBookId: row.addressBookId,
  photoId: row.photoId,
  currency: row.currency,
  checkInTime: row.checkInTime,
  checkOutTime: row.checkOutTime,
  maxGuests: row.maxGuests,
  suggestedNightlyRate: row.suggestedNightlyRate,
  seasonStartMonth: row.seasonStartMonth,
  seasonEndMonth: row.seasonEndMonth,
});

export const toBooking = (row: typeof schema.booking.$inferSelect): Booking => ({
  id: row.id,
  propertyId: row.propertyId,
  code: row.code,
  contactId: row.contactId,
  checkIn: row.checkIn as PlainDate,
  checkOut: row.checkOut as PlainDate,
  guests: row.guests,
  status: row.status,
  nightlyRate: row.nightlyRate,
  customTotal: row.customTotal,
  deposit: row.deposit,
  color: row.color,
  notes: row.notes,
});

export const toContact = (row: typeof schema.contact.$inferSelect): Contact => ({
  id: row.id,
  addressBookId: row.addressBookId,
  name: row.name,
  phone: row.phone,
  email: row.email,
  city: row.city,
  createdAt: row.createdAt.toISOString(),
});

export const toExpense = (row: typeof schema.expense.$inferSelect): Expense => ({
  id: row.id,
  propertyId: row.propertyId,
  date: row.date as PlainDate,
  category: row.category,
  description: row.description,
  amount: row.amount,
  chargedToGuest: row.chargedToGuest,
  pending: row.pending,
});

export const toHouseEvent = (row: typeof schema.houseEvent.$inferSelect): HouseEvent => ({
  id: row.id,
  propertyId: row.propertyId,
  date: row.date as PlainDate,
  time: row.time,
  title: row.title,
  notes: row.notes,
  done: row.done,
  plannedExpense: row.expenseCategory && {
    category: row.expenseCategory,
    estimate: row.estimatedAmount,
  },
  expenseId: row.expenseId,
});

export const toDocument = (row: typeof schema.bookingDocument.$inferSelect): BookingDocument => ({
  id: row.id,
  bookingId: row.bookingId,
  type: row.type,
  fileName: row.fileName,
  size: row.size,
  contentType: row.contentType,
  storageKey: row.storageKey,
  uploadedAt: row.uploadedAt.toISOString(),
});

export const toPayment = (row: typeof schema.bookingPayment.$inferSelect): Payment => ({
  id: row.id,
  bookingId: row.bookingId,
  amount: row.amount,
  paidOn: row.paidOn as PlainDate,
});
