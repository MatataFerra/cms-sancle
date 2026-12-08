"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";

import { SEED_USER } from "@/data/seed";
import type { MemberRole } from "@/domain/permissions";

import { localRepository } from "./local/local-repository";
import { seedData, useLocalStore } from "./local/store";
import type { Repository } from "./repository";

export function useRepository(): Repository {
  return localRepository;
}

/** True once the persisted local data has been read from localStorage. */
export function useHasHydrated(): boolean {
  return useSyncExternalStore(
    (onChange) => useLocalStore.persist.onFinishHydration(onChange),
    () => useLocalStore.persist.hasHydrated(),
    () => false,
  );
}

export function rehydrateLocalData() {
  void useLocalStore.persist.rehydrate();
}

export function resetLocalData() {
  useLocalStore.setState(seedData());
}

export function useCurrentUser() {
  return SEED_USER;
}

export function useMyProperties() {
  const properties = useLocalStore((s) => s.properties);
  const members = useLocalStore((s) => s.members);
  return useMemo(
    () =>
      properties.filter((p) =>
        members.some((m) => m.propertyId === p.id && m.userId === SEED_USER.id),
      ),
    [properties, members],
  );
}

export function usePropertyBySlug(slug: string) {
  const properties = useMyProperties();
  return properties.find((p) => p.slug === slug);
}

/** The signed-in user's role on a property (or the dev override). */
export function useRole(propertyId: string): MemberRole | null {
  const members = useLocalStore((s) => s.members);
  const override = useLocalStore((s) => s.roleOverride);
  const member = members.find((m) => m.propertyId === propertyId && m.userId === SEED_USER.id);
  if (!member) return null;
  return override ?? member.role;
}

export function setRoleOverride(role: MemberRole | null) {
  useLocalStore.setState({ roleOverride: role });
}

/** Everything a property screen needs, scoped to that property. */
export function usePropertyData(propertyId: string) {
  const bookings = useLocalStore((s) => s.bookings);
  const contacts = useLocalStore((s) => s.contacts);
  const expenses = useLocalStore((s) => s.expenses);
  const documents = useLocalStore((s) => s.documents);

  return useMemo(() => {
    const propertyBookings = bookings.filter((b) => b.propertyId === propertyId);
    const bookingIds = new Set(propertyBookings.map((b) => b.id));
    return {
      bookings: propertyBookings,
      contacts: contacts.filter((c) => c.propertyId === propertyId),
      expenses: expenses.filter((e) => e.propertyId === propertyId),
      documents: documents.filter((d) => bookingIds.has(d.bookingId)),
    };
  }, [bookings, contacts, expenses, documents, propertyId]);
}

export type PropertyData = ReturnType<typeof usePropertyData>;

/** Triggers the one-time localStorage rehydration and reports when it's done. */
export function useLocalDataReady(): boolean {
  const hydrated = useHasHydrated();
  useEffect(() => {
    if (!useLocalStore.persist.hasHydrated()) rehydrateLocalData();
  }, []);
  return hydrated;
}
