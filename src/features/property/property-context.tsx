"use client";

import { createContext, use, type ReactNode } from "react";

import type { PropertyData } from "@/data/hooks";
import type { Contact, Property } from "@/domain/model";
import { can, type Action, type MemberRole } from "@/domain/permissions";
import type { PlainDate } from "@/lib/dates";

export type PropertyContextValue = {
  property: Property;
  role: MemberRole;
  data: PropertyData;
  /** Today in Argentina, computed once on the client after hydration. */
  today: PlainDate;
};

const PropertyContext = createContext<PropertyContextValue | null>(null);

export function PropertyProvider({
  value,
  children,
}: {
  value: PropertyContextValue | null;
  children: ReactNode;
}) {
  return <PropertyContext value={value}>{children}</PropertyContext>;
}

/** Renders its children once the property data is available, a skeleton until then. */
export function PropertyReady({
  fallback,
  children,
}: {
  fallback: ReactNode;
  children: ReactNode;
}) {
  return use(PropertyContext) ? children : fallback;
}

export function useProperty(): PropertyContextValue {
  const value = use(PropertyContext);
  if (!value) throw new Error("useProperty must be used inside <PropertyProvider>");
  return value;
}

export function useCan(action: Action): boolean {
  return can(useProperty().role, action);
}

/** Guest name for a booking: contact name, "Uso propio" or a dash. */
export function useGuestName() {
  const { data } = useProperty();
  const byId = new Map<string, Contact>(data.contacts.map((c) => [c.id, c]));
  return (booking: { contactId: string | null }) =>
    booking.contactId === null ? "Uso propio" : (byId.get(booking.contactId)?.name ?? "—");
}
