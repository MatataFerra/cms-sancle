import { describe, expect, it } from "vitest";

import { seedBookings, seedContacts } from "@/data/seed";

import { contactStats, contactTag, duplicateNameError, findContactByName } from "../contacts";
import { date } from "./test-utils";

describe("findContactByName", () => {
  it("matches case-insensitively and ignores extra spaces", () => {
    expect(findContactByName(seedContacts, "  pablo   GÓMEZ ")?.id).toBe("contact-gomez");
  });

  it("returns nothing for blank or unknown names", () => {
    expect(findContactByName(seedContacts, "   ")).toBeUndefined();
    expect(findContactByName(seedContacts, "Juan Pérez")).toBeUndefined();
  });
});

describe("contactStats", () => {
  it("sums stays, nights and billed total", () => {
    expect(contactStats("contact-gomez", seedBookings)).toMatchObject({
      stays: 2,
      nights: 14,
      billed: 7 * 70_000 + 7 * 90_000,
    });
  });
});

describe("contactTag", () => {
  const today = date("2026-12-07");

  it("shows the next stay first", () => {
    expect(contactTag("contact-gomez", seedBookings, today)).toEqual({
      kind: "upcoming",
      checkIn: "2026-12-26",
    });
  });

  it("marks returning guests without upcoming stays as recurring", () => {
    expect(contactTag("contact-gomez", seedBookings, date("2027-03-01"))).toEqual({
      kind: "recurring",
    });
  });

  it("marks one-time past guests as past", () => {
    expect(contactTag("contact-molina", seedBookings, date("2027-03-01"))).toEqual({
      kind: "past",
    });
  });
});

describe("duplicateNameError", () => {
  const contacts = [
    { id: "a", name: "Pablo Gómez" },
    { id: "b", name: "Ana" },
  ];

  it("flags another contact with the same name, ignoring case and spaces", () => {
    expect(duplicateNameError(contacts, "b", "pablo  gómez")).toBe(
      "Ya hay un contacto llamado Pablo Gómez.",
    );
  });

  it("lets a contact keep or re-case its own name", () => {
    expect(duplicateNameError(contacts, "a", "PABLO GÓMEZ")).toBeNull();
  });
});
