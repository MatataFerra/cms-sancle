import { describe, expect, it } from "vitest";

import { isThrowawayEmail } from "../email";

describe("isThrowawayEmail", () => {
  it.each(["alguien@mailinator.com", "Alguien@10MinuteMail.com", "x@inbox.mailinator.com"])(
    "refuses %j",
    (email) => {
      expect(isThrowawayEmail(email)).toBe(true);
    },
  );

  it.each(["rocio@gmail.com", "admin@administratupropiedad.com.ar", "no-es-un-email"])(
    "lets %j through",
    (email) => {
      expect(isThrowawayEmail(email)).toBe(false);
    },
  );
});
