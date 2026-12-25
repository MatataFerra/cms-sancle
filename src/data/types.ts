import type { CurrentUser } from "@/auth/current-user";
import type {
  Booking,
  BookingDocument,
  Contact,
  Expense,
  HouseEvent,
  Payment,
  Property,
} from "@/domain/model";
import type { MemberRole } from "@/domain/permissions";
import type { NightKind } from "@/domain/property-outlook";
import type { RecordOrigin } from "@/domain/record-origin";
import type { PlainDate } from "@/lib/dates";

/** Everything a property screen reads, scoped to one property. */
export type PropertyData = {
  bookings: Booking[];
  contacts: Contact[];
  expenses: Expense[];
  events: HouseEvent[];
  documents: BookingDocument[];
  payments: Payment[];
  /**
   * Guest stays across every property of this agenda the user belongs to (this one included),
   * for contact history and returning-guest counts.
   */
  guestStays: GuestStay[];
  /** Who created each booking, expense, event, payment and document, and when, keyed by its id. */
  origins: Record<string, RecordOrigin>;
};

export type GuestStay = Booking & { property: { slug: string; name: string } };

/** What the switcher, header and loading states need of a property before its data arrives. */
export type PropertyLink = Pick<
  Property,
  "id" | "slug" | "name" | "description" | "photoId" | "seasonStartMonth" | "seasonEndMonth"
> & { role: MemberRole };

export type PropertyView = {
  user: CurrentUser;
  /** Every property the user belongs to, for the switcher. */
  properties: PropertyLink[];
  property: Property;
  role: MemberRole;
  /** Its agenda is its own, not the one a person shares across their properties. */
  ownAgenda: boolean;
  data: PropertyData;
  /** Today in Argentina, computed on the server at request time. */
  today: PlainDate;
};

/** A stay as the properties list shows it. */
export type OutlookStay = {
  guest: string;
  checkIn: PlainDate;
  checkOut: PlainDate;
  ownerUse: boolean;
};

export type PropertySummary = Property & {
  role: MemberRole;
  tonight: OutlookStay | null;
  nextArrival: OutlookStay | null;
  /** From tonight, one per night (see OUTLOOK_DAYS). */
  nights: NightKind[];
  occupancy: number;
  upcomingStays: number;
  /** Null when the role can't see money. */
  receivable: number | null;
};
