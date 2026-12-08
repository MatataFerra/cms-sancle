"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

import {
  seedBookings,
  seedContacts,
  seedDocuments,
  seedExpenses,
  seedMembers,
  seedProperties,
} from "@/data/seed";
import type { Booking, BookingDocument, Contact, Expense, Member, Property } from "@/domain/model";
import type { MemberRole } from "@/domain/permissions";

export type LocalData = {
  properties: Property[];
  members: Member[];
  bookings: Booking[];
  contacts: Contact[];
  documents: BookingDocument[];
  expenses: Expense[];
  /** Dev-only role override to preview what an admin sees. */
  roleOverride: MemberRole | null;
};

export const seedData = (): LocalData => ({
  properties: seedProperties,
  members: seedMembers,
  bookings: seedBookings,
  contacts: seedContacts,
  documents: seedDocuments,
  expenses: seedExpenses,
  roleOverride: null,
});

/**
 * Stage-3 persistence: the whole dataset lives in localStorage. Hydration is manual
 * (`skipHydration`) and gated by <LocalDataGate>, so server and first client render match.
 */
export const useLocalStore = create<LocalData>()(
  persist(seedData, {
    name: "cms-sancle:local-data",
    version: 1,
    // window.* so the server (Node 26 ships an experimental global localStorage) never touches it.
    storage: createJSONStorage(() => window.localStorage),
    skipHydration: true,
  }),
);
