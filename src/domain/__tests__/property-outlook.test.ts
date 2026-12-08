import { describe, expect, it } from "vitest";

import { seedBookings, seedPayments, SEED_PROPERTY_ID } from "@/data/seed";

import { OUTLOOK_DAYS, propertyOutlook } from "../property-outlook";
import { date } from "./test-utils";

const bookings = seedBookings.filter((b) => b.propertyId === SEED_PROPERTY_ID);

describe("propertyOutlook", () => {
  it("is free tonight before the season and points at the next arrival", () => {
    const outlook = propertyOutlook(bookings, seedPayments, date("2026-12-08"));
    expect(outlook.tonight).toBeNull();
    expect(outlook.nextArrival?.id).toBe("booking-molina");
    expect(outlook.nights).toHaveLength(OUTLOOK_DAYS);
    // Dec 12–14 (Molina, 3) + Dec 26–Jan 6 within 30 nights from Dec 8 (Gómez 7, Fernández 4)
    expect(outlook.nights.filter((n) => n === "rented")).toHaveLength(14);
    expect(outlook.occupancy).toBeCloseTo(14 / 30);
  });

  it("shows who is staying and skips them as the next arrival", () => {
    const outlook = propertyOutlook(bookings, seedPayments, date("2027-01-05"));
    expect(outlook.tonight?.id).toBe("booking-fernandez");
    expect(outlook.nextArrival?.id).toBe("booking-rossi");
  });

  it("marks owner-use nights apart", () => {
    const outlook = propertyOutlook(bookings, seedPayments, date("2027-01-10"));
    expect(outlook.tonight?.status).toBe("owner_use");
    expect(outlook.nights.slice(0, 4)).toEqual(["owner", "owner", "owner", "owner"]);
  });

  it("adds up what guests still owe", () => {
    const outlook = propertyOutlook(bookings, seedPayments, date("2026-12-08"));
    // Everything this season minus collected deposits (2026 seasons are paid in full).
    expect(outlook.receivable).toBe(2_885_000);
    expect(outlook.upcomingStays).toBe(6);
  });
});
