import { describe, expect, it } from "vitest";

import { seedBookings, seedExpenses } from "@/data/seed";

import { canChargeToGuest, stayForDate, stayIncidents } from "../expense-stay";
import { date } from "./test-utils";

describe("stayForDate", () => {
  it("prefers the booking checking out that day", () => {
    // Jan 10: Fernández leaves, owner use starts → the expense belongs to Fernández.
    expect(stayForDate(seedBookings, date("2027-01-10"))?.id).toBe("booking-fernandez");
  });

  it("falls back to the booking occupying that night", () => {
    expect(stayForDate(seedBookings, date("2027-01-18"))?.id).toBe("booking-rossi");
  });

  it("is empty when the property was free", () => {
    expect(stayForDate(seedBookings, date("2027-01-22"))).toBeUndefined();
  });
});

describe("canChargeToGuest", () => {
  it("is allowed while a guest is staying", () => {
    expect(canChargeToGuest(seedBookings, date("2027-01-18"))).toBe(true);
  });

  it("is not allowed during owner use or when free", () => {
    expect(canChargeToGuest(seedBookings, date("2027-01-12"))).toBe(false);
    expect(canChargeToGuest(seedBookings, date("2027-01-22"))).toBe(false);
  });
});

describe("stayIncidents", () => {
  it("lists damages, issues and others for the stay, without cleaning", () => {
    const fernandez = { id: "booking-fernandez" };
    const { incidents, ownerCost } = stayIncidents(fernandez, seedBookings, seedExpenses);
    expect(incidents.map((e) => e.id)).toEqual(["expense-04"]);
    expect(ownerCost).toBe(38_000);
  });

  it("includes plumbing: a leak happens during the stay", () => {
    const leak = seedExpenses
      .filter((e) => e.id === "expense-04")
      .map((e) => ({ ...e, id: "leak", category: "plumbing" as const }));
    const { incidents } = stayIncidents({ id: "booking-fernandez" }, seedBookings, leak);
    expect(incidents.map((e) => e.id)).toEqual(["leak"]);
  });

  it("excludes amounts charged to the guest from the owner's cost", () => {
    const { incidents, ownerCost } = stayIncidents(
      { id: "booking-rossi" },
      seedBookings,
      seedExpenses,
    );
    expect(incidents.map((e) => e.id)).toEqual(["expense-07"]);
    expect(ownerCost).toBe(0);
  });
});
