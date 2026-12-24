import { describe, expect, it } from "vitest";

import type { PropertyLink } from "@/data/types";
import type { PlainDate } from "@/lib/dates";

import { pendingChrome, type PropertyChrome } from "../chrome";

const link = (slug: string, role: PropertyLink["role"]): PropertyLink => ({
  id: slug,
  slug,
  name: slug,
  description: null,
  photoId: null,
  role,
  seasonStartMonth: 11,
  seasonEndMonth: 3,
});

const choza = link("choza", "owner");
const duplex = link("duplex", "admin");
const last: PropertyChrome = {
  user: { id: "u1", name: "Ana", email: "ana@ejemplo.invalid" } as PropertyChrome["user"],
  properties: [choza, duplex],
  property: choza,
  today: "2026-12-24" as PlainDate,
  counts: { stays: 2, expenses: 0, contacts: 11 },
  pending: false,
};

describe("pendingChrome", () => {
  it("draws the property being opened, with the user's role there", () => {
    expect(pendingChrome(last, "duplex")).toMatchObject({
      property: { slug: "duplex", role: "admin" },
      pending: true,
    });
  });

  it("is null for a property that isn't in the user's list", () => {
    expect(pendingChrome(last, "ajena")).toBeNull();
  });
});
