import { describe, expect, it } from "vitest";

import { invitationInputSchema, propertyInputSchema, slugify } from "../property";

describe("slugify", () => {
  it.each([
    ["Dúplex San Clemente", "duplex-san-clemente"],
    ["  Casa — Mar de Ajó!! ", "casa-mar-de-ajo"],
    ["Ñandú 2", "nandu-2"],
    ["???", ""],
  ])("%j → %j", (name, slug) => {
    expect(slugify(name)).toBe(slug);
  });

  it("caps the length without a trailing dash", () => {
    const slug = slugify("a".repeat(47) + " bcd");
    expect(slug.length).toBeLessThanOrEqual(48);
    expect(slug.endsWith("-")).toBe(false);
  });
});

describe("property and invitation input", () => {
  it("trims and nulls an empty description", () => {
    expect(propertyInputSchema.parse({ name: " Casa ", description: " " })).toEqual({
      name: "Casa",
      description: null,
    });
  });

  it("lowercases invited emails", () => {
    expect(invitationInputSchema.parse({ email: " Ana@Mail.com ", role: "admin" }).email).toBe(
      "ana@mail.com",
    );
  });
});
