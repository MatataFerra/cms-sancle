import { describe, expect, it } from "vitest";

import { agendaHeir } from "../agenda";

describe("agendaHeir", () => {
  const members = [
    { userId: "creator", role: "owner" as const },
    { userId: "co-owner", role: "owner" as const },
    { userId: "admin", role: "admin" as const },
  ];

  it("gives the agenda to the owner doing the removal", () => {
    expect(agendaHeir(members, "creator", "co-owner")).toBe("co-owner");
  });

  it("never leaves it with the holder when they remove themselves", () => {
    expect(agendaHeir(members, "creator", "creator")).toBe("co-owner");
  });

  it("only hands it to an owner", () => {
    expect(agendaHeir(members, "creator", "admin")).toBe("co-owner");
    expect(
      agendaHeir(
        [
          { userId: "creator", role: "owner" },
          { userId: "admin", role: "admin" },
        ],
        "creator",
        "creator",
      ),
    ).toBeNull();
  });
});
