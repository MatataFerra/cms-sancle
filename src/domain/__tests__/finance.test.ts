import { describe, expect, it } from "vitest";

import { seedBookings, seedExpenses } from "@/data/seed";

import { monthlyFinance } from "../finance";
import { month } from "./test-utils";

describe("monthlyFinance — spec §8 acceptance (January 2027)", () => {
  const result = monthlyFinance(seedBookings, seedExpenses, month("2027-01"));

  it("prorates income by night across month boundaries", () => {
    expect(result.income).toBe(2_365_000);
  });

  it("sums expenses not charged to the guest", () => {
    expect(result.expenses).toBe(229_000);
  });

  it("reports recovered amounts apart, without subtracting them from net", () => {
    expect(result.recovered).toBe(15_000);
    expect(result.net).toBe(2_136_000);
  });

  it("computes a 90% margin", () => {
    expect(Math.round((result.margin ?? 0) * 100)).toBe(90);
  });

  it("counts guest nights for occupancy, excluding owner use", () => {
    // Jan 1 (Gómez) + 3–9 (Fernández, 7) + 14–20 (Rossi, 7) + 24–30 (Benítez, 7) + 31 (Paz)
    expect(result.rentedNights).toBe(23);
    expect(result.ownerUseNights).toBe(4);
    expect(result.occupancy).toBeCloseTo(23 / 31);
  });

  it("breaks expenses down by category", () => {
    expect(result.expensesByCategory).toEqual({
      damage: 38_000,
      maintenance: 62_000,
      cleaning: 75_000,
      utilities: 54_000,
      issue: 0,
      other: 0,
    });
  });
});

describe("monthlyFinance — edge cases", () => {
  it("splits a stay across December and January by nights", () => {
    const december = monthlyFinance(seedBookings, [], month("2026-12"));
    // Molina 3 × 60.000 + Gómez 6 of 7 nights × 90.000
    expect(december.income).toBe(180_000 + 540_000);
  });

  it("has no margin when there is no income", () => {
    const empty = monthlyFinance([], seedExpenses, month("2027-03"));
    expect(empty.income).toBe(0);
    expect(empty.margin).toBeNull();
  });
});
