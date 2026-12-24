import type { CurrentUser } from "@/auth/current-user";
import type { PropertyLink, PropertyView } from "@/data/types";
import { upcomingStays } from "@/domain/booking";
import type { PlainDate } from "@/lib/dates";

/** What the header and dock draw: known for every property of the user, not just the open one. */
export type PropertyChrome = {
  user: CurrentUser;
  properties: PropertyLink[];
  property: PropertyLink;
  today: PlainDate;
  /** Tab counters. While `pending` they are the previous property's: only good for sizing. */
  counts: { stays: number; expenses: number; contacts: number };
  pending: boolean;
};

export function chromeOf({ user, properties, property, role, today, data }: PropertyView) {
  return {
    user,
    properties,
    property: { ...property, role },
    today,
    counts: {
      stays: upcomingStays(data.bookings, today).length,
      expenses: data.expenses.filter((e) => e.pending).length,
      contacts: data.contacts.length,
    },
    pending: false,
  } satisfies PropertyChrome;
}

/** The chrome of a property whose data is still loading, or null if the user's list lacks it. */
export function pendingChrome(last: PropertyChrome, slug: string): PropertyChrome | null {
  const property = last.properties.find((p) => p.slug === slug);
  return property ? { ...last, property, pending: true } : null;
}
