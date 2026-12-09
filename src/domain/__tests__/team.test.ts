import { describe, expect, it } from "vitest";

import {
  groupInvitations,
  joinNames,
  MAX_TEAM_PROPERTIES,
  teamInvitationInputSchema,
} from "../team";

const A = "0190c0de-0000-7000-8000-00000000000a";
const B = "0190c0de-0000-7000-8000-00000000000b";

describe("joinNames", () => {
  it("joins in Spanish", () => {
    expect(joinNames(["Dúplex"])).toBe("Dúplex");
    expect(joinNames(["Dúplex", "Casa"])).toBe("Dúplex y Casa");
    expect(joinNames(["A", "B", "C"])).toBe("A, B y C");
  });
});

describe("teamInvitationInputSchema", () => {
  it("needs at least one property and dedupes them", () => {
    const empty = teamInvitationInputSchema.safeParse({
      email: "a@b.co",
      role: "admin",
      propertyIds: [],
    });
    expect(empty.error?.issues[0]?.message).toBe("Elegí al menos una propiedad.");
    const parsed = teamInvitationInputSchema.parse({
      email: " Ana@B.co ",
      role: "admin",
      propertyIds: [A, B, A],
    });
    expect(parsed).toEqual({ email: "ana@b.co", role: "admin", propertyIds: [A, B] });
  });

  it("caps how many properties one invitation can cover", () => {
    const ids = (n: number) =>
      Array.from({ length: n }, (_, i) => `00000000-0000-4000-8000-${String(i).padStart(12, "0")}`);
    const input = (n: number) => ({ email: "a@b.co", role: "admin", propertyIds: ids(n) });
    expect(teamInvitationInputSchema.safeParse(input(MAX_TEAM_PROPERTIES)).success).toBe(true);
    expect(
      teamInvitationInputSchema.safeParse(input(MAX_TEAM_PROPERTIES + 1)).error?.issues[0]?.message,
    ).toBe("Elegí menos propiedades.");
  });
});

describe("groupInvitations", () => {
  const now = new Date("2026-12-08T12:00:00Z");
  const row = (id: string, batchId: string, propertyId: string, expiresAt: string) => ({
    id,
    batchId,
    propertyId,
    email: "ana@b.co",
    role: "admin" as const,
    expiresAt: new Date(expiresAt),
  });

  it("groups rows sent together and flags expired batches", () => {
    const batches = groupInvitations(
      [
        row("1", "batch-1", A, "2026-12-15T12:00:00Z"),
        row("2", "batch-1", B, "2026-12-15T12:00:00Z"),
        row("3", "batch-0", A, "2026-12-01T12:00:00Z"),
      ],
      now,
    );
    expect(batches).toHaveLength(2);
    expect(batches[0]).toMatchObject({ batchId: "batch-1", propertyIds: [A, B], expired: false });
    expect(batches[1]).toMatchObject({ batchId: "batch-0", expired: true });
  });
});
