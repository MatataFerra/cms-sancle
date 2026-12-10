import { describe, expect, it } from "vitest";

import { contactInputSchema } from "../contact-input";

describe("contactInputSchema", () => {
  it("trims the name and stores blank optionals as null", () => {
    expect(
      contactInputSchema.parse({ name: "  Ana Paz ", phone: "", email: "", city: "  " }),
    ).toEqual({ name: "Ana Paz", phone: null, email: null, city: null });
  });

  it("rejects an empty name", () => {
    const result = contactInputSchema.safeParse({
      name: " ",
      phone: null,
      email: null,
      city: null,
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("Falta el nombre.");
  });

  it("trims a pasted email before checking it", () => {
    expect(
      contactInputSchema.parse({ name: "Ana", phone: null, email: " ana@x.com ", city: null })
        .email,
    ).toBe("ana@x.com");
    expect(
      contactInputSchema.parse({ name: "Ana", phone: null, email: "   ", city: null }).email,
    ).toBeNull();
  });

  it("rejects an invalid email", () => {
    const result = contactInputSchema.safeParse({
      name: "Ana",
      phone: null,
      email: "ana@",
      city: null,
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe("El email no es válido.");
  });
});
