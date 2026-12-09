"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

import type { PlainDate } from "@/lib/dates";

/** The dates the booking form is holding right now, before saving. */
export type DraftRange = { checkIn: PlainDate; checkOut: PlainDate };

type DraftRangeStore = {
  range: DraftRange | null;
  setRange: (range: DraftRange | null) => void;
};

const DraftRangeContext = createContext<DraftRangeStore>({
  range: null,
  setRange: () => undefined,
});

/**
 * Lets the calendar grid draw the dates the side form is editing, so the month shows what
 * you're about to save. Without a provider the form works the same and nothing is drawn.
 */
export function DraftRangeProvider({ children }: { children: ReactNode }) {
  const [range, setRange] = useState<DraftRange | null>(null);
  return <DraftRangeContext value={{ range, setRange }}>{children}</DraftRangeContext>;
}

export function useDraftRange(): DraftRange | null {
  return useContext(DraftRangeContext).range;
}

/** Publishes the form's dates while it's mounted; clears them when it goes away. */
export function usePublishDraftRange(checkIn: PlainDate | null, checkOut: PlainDate | null) {
  const { setRange } = useContext(DraftRangeContext);
  useEffect(() => {
    setRange(checkIn && checkOut && checkOut > checkIn ? { checkIn, checkOut } : null);
  }, [checkIn, checkOut, setRange]);
  useEffect(
    () => () => {
      setRange(null);
    },
    [setRange],
  );
}
