"use client";

import { notFound } from "next/navigation";
import { createContext, Suspense, use, type ReactNode } from "react";

import { useUiState } from "@/data/hooks";
import type { PropertyView } from "@/data/types";
import type { Contact } from "@/domain/model";
import { can, type Action } from "@/domain/permissions";
import { originLabel, type OriginStyle } from "@/domain/record-origin";
import { currencySymbol, formatMoney, formatSignedMoney } from "@/lib/format";

export type PropertyContextValue = PropertyView;

/** Holds the promise the layout starts on the server; readers resolve it with `use()`. */
const PropertyContext = createContext<Promise<PropertyView | null> | null>(null);

export function PropertyProvider({
  view,
  children,
}: {
  view: Promise<PropertyView | null>;
  children: ReactNode;
}) {
  return <PropertyContext value={view}>{children}</PropertyContext>;
}

/** Suspends until the property data arrives. 404 when the user can't see the property. */
export function useProperty(): PropertyContextValue {
  const promise = use(PropertyContext);
  if (!promise) throw new Error("useProperty must be used inside <PropertyProvider>");
  const view = use(promise);
  const roleOverride = useUiState((s) => s.roleOverride);
  if (!view) notFound();
  // Dev preview can only narrow permissions, never widen them.
  const role =
    process.env.NODE_ENV !== "production" && roleOverride === "admin" ? "admin" : view.role;
  return { ...view, role };
}

/** Streams a screen in once the property data is available. */
export function PropertyReady({
  fallback,
  children,
}: {
  fallback: ReactNode;
  children: ReactNode;
}) {
  return <Suspense fallback={fallback}>{children}</Suspense>;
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

/**
 * "Cargada por Ana · 3 dic" for a booking, expense, payment or document, or null while a
 * just-created record waits for the refreshed view.
 */
export function useOriginLabel() {
  const { user, today, data } = useProperty();
  return (recordId: string, style: OriginStyle): string | null => {
    const origin = data.origins[recordId];
    return origin ? originLabel(origin, { id: user.id, today }, style) : null;
  };
}

/** Money in the property's currency: `format`, `signed` (typographic minus) and the input `symbol`. */
export function useMoney() {
  const { currency } = useProperty().property;
  return {
    format: (amount: number) => formatMoney(amount, currency),
    signed: (amount: number) => formatSignedMoney(amount, currency),
    symbol: currencySymbol(currency),
  };
}
