import type { CurrentUser } from "@/auth/current-user";
import type { Booking, BookingDocument, Contact, Expense, Payment, Property } from "@/domain/model";
import type { MemberRole } from "@/domain/permissions";
import type { PlainDate } from "@/lib/dates";

/** Everything a property screen reads, scoped to one property. */
export type PropertyData = {
  bookings: Booking[];
  contacts: Contact[];
  expenses: Expense[];
  documents: BookingDocument[];
  payments: Payment[];
  /**
   * Guest stays across every property of this agenda the user belongs to (this one included),
   * for contact history and returning-guest counts.
   */
  guestStays: GuestStay[];
};

export type GuestStay = Booking & { property: { slug: string; name: string } };

export type PropertyLink = { slug: string; name: string; role: MemberRole };

export type PropertyView = {
  user: CurrentUser;
  /** Every property the user belongs to, for the switcher. */
  properties: PropertyLink[];
  property: Property;
  role: MemberRole;
  data: PropertyData;
  /** Today in Argentina, computed on the server at request time. */
  today: PlainDate;
};

export type PropertySummary = Property & {
  role: MemberRole;
  upcomingStays: number;
  contacts: number;
};
