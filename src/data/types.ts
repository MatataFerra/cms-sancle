import type { CurrentUser } from "@/auth/current-user";
import type { Booking, BookingDocument, Contact, Expense, Property } from "@/domain/model";
import type { MemberRole } from "@/domain/permissions";
import type { PlainDate } from "@/lib/dates";

/** Everything a property screen reads, scoped to one property. */
export type PropertyData = {
  bookings: Booking[];
  contacts: Contact[];
  expenses: Expense[];
  documents: BookingDocument[];
};

export type PropertyView = {
  user: CurrentUser;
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
