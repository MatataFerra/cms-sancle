import type { PlainDate } from "@/lib/dates";

import { bookingTotal, nights, sortByCheckIn } from "./booking";
import type { Booking, Contact } from "./model";

function normalizeName(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLocaleLowerCase("es-AR");
}

/** Contact names are unique per property, case-insensitively (recognizes returning guests). */
export function findContactByName<T extends Pick<Contact, "name">>(
  contacts: readonly T[],
  name: string,
): T | undefined {
  const target = normalizeName(name);
  if (!target) return undefined;
  return contacts.find((c) => normalizeName(c.name) === target);
}

/** Error message when renaming a contact would collide with another one in the agenda. */
export function duplicateNameError(
  contacts: readonly Pick<Contact, "id" | "name">[],
  contactId: string,
  name: string,
): string | null {
  const other = findContactByName(contacts, name);
  return other && other.id !== contactId ? `Ya hay un contacto llamado ${other.name}.` : null;
}

export function contactBookings<T extends Pick<Booking, "contactId" | "checkIn" | "checkOut">>(
  contactId: string,
  bookings: readonly T[],
): T[] {
  return sortByCheckIn(bookings.filter((b) => b.contactId === contactId));
}

export function contactStats(contactId: string, bookings: readonly Booking[]) {
  const stays = contactBookings(contactId, bookings);
  return {
    stays: stays.length,
    nights: stays.reduce((sum, b) => sum + nights(b), 0),
    billed: stays.reduce((sum, b) => sum + bookingTotal(b), 0),
    lastStay: stays.at(-1),
  };
}

export type ContactTag =
  { kind: "upcoming"; checkIn: PlainDate } | { kind: "recurring" } | { kind: "past" };

/** List tag (spec §5): "Próxima: 3 ene", "Recurrente" or "Pasado". */
export function contactTag(
  contactId: string,
  bookings: readonly Booking[],
  today: PlainDate,
): ContactTag {
  const stays = contactBookings(contactId, bookings);
  const upcoming = stays.find((b) => b.checkOut > today);
  if (upcoming) return { kind: "upcoming", checkIn: upcoming.checkIn };
  return stays.length > 1 ? { kind: "recurring" } : { kind: "past" };
}
