import { describe, expect, it } from "vitest";

import { fitWithin, pendingPhotoKey, photoStorageKey } from "../property-photo";

describe("fitWithin", () => {
  it("caps the longest side and keeps the proportions", () => {
    expect(fitWithin(4032, 3024, 1600)).toEqual({ width: 1600, height: 1200 });
    expect(fitWithin(3024, 4032, 1600)).toEqual({ width: 1200, height: 1600 });
  });

  it("never enlarges a small image", () => {
    expect(fitWithin(800, 600, 1600)).toEqual({ width: 800, height: 600 });
  });
});

describe("photo keys", () => {
  it("lives under the property, with uploads first under pending/", () => {
    expect(photoStorageKey("p1", "f1")).toBe("properties/p1/photo/f1");
    expect(pendingPhotoKey("p1", "f1")).toBe("pending/properties/p1/photo/f1");
  });
});
