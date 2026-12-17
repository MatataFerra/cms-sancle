import { describe, expect, it } from "vitest";

import { originLabel, type RecordOrigin } from "@/domain/record-origin";

import { date } from "./test-utils";

const viewer = { id: "u-me", today: date("2026-12-16") };
const createdAt = "2026-12-03T15:00:00.000Z";
const byAna: RecordOrigin = { authorId: "u-ana", authorName: "Ana", createdAt };
const byMe: RecordOrigin = { authorId: "u-me", authorName: "Matías", createdAt };
const noAuthor: RecordOrigin = { authorId: null, authorName: null, createdAt };

describe("originLabel", () => {
  it("names the author", () => {
    expect(originLabel(byAna, viewer, "cargada")).toBe("Cargada por Ana · 3 dic");
    expect(originLabel(byAna, viewer, "cargado")).toBe("Cargado por Ana · 3 dic");
    expect(originLabel(byAna, viewer, "short")).toBe("Ana · 3 dic");
  });

  it("says vos when the viewer is the author", () => {
    expect(originLabel(byMe, viewer, "cargada")).toBe("Cargada por vos · 3 dic");
    expect(originLabel(byMe, viewer, "short")).toBe("Vos · 3 dic");
  });

  it("shows only the date for records without an author", () => {
    expect(originLabel(noAuthor, viewer, "cargada")).toBe("Cargada el 3 dic");
    expect(originLabel(noAuthor, viewer, "cargado")).toBe("Cargado el 3 dic");
    expect(originLabel(noAuthor, viewer, "short")).toBe("3 dic");
  });

  it("treats an author whose name is gone as no author", () => {
    const gone: RecordOrigin = { authorId: "u-gone", authorName: null, createdAt };
    expect(originLabel(gone, viewer, "cargada")).toBe("Cargada el 3 dic");
  });
});
