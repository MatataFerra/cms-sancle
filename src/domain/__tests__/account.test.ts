import { describe, expect, it } from "vitest";

import { deactivationBlockers } from "../account";

describe("deactivationBlockers", () => {
  it("blocks when you're the only owner and others are members", () => {
    expect(deactivationBlockers([{ name: "Dúplex", owners: 1, members: 3 }])).toEqual(["Dúplex"]);
  });

  it("allows it when another owner stays, or nobody else is there", () => {
    expect(
      deactivationBlockers([
        { name: "Dúplex", owners: 2, members: 3 },
        { name: "Cabaña", owners: 1, members: 1 },
      ]),
    ).toEqual([]);
  });
});
