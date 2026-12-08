import { describe, expect, it } from "vitest";

import {
  documentChecklist,
  isDocumentationComplete,
  missingDocumentTypes,
  nextDocumentType,
} from "../documents";
import type { DocumentType } from "../model";

const docs = (...types: DocumentType[]) => types.map((type) => ({ type }));

describe("documents", () => {
  it("is complete with one of each required type", () => {
    expect(isDocumentationComplete(docs("id_card", "contract", "deposit_receipt"))).toBe(true);
    expect(isDocumentationComplete(docs("id_card", "deposit_receipt", "other"))).toBe(false);
  });

  it("reports what is missing (Fernández lacks the contract)", () => {
    expect(missingDocumentTypes(docs("id_card", "deposit_receipt"))).toEqual(["contract"]);
    expect(documentChecklist(docs("id_card"))).toEqual([
      { type: "id_card", uploaded: true },
      { type: "contract", uploaded: false },
      { type: "deposit_receipt", uploaded: false },
    ]);
  });

  it("moves the selector to the next missing type, then to other", () => {
    expect(nextDocumentType(docs())).toBe("id_card");
    expect(nextDocumentType(docs("id_card"))).toBe("contract");
    expect(nextDocumentType(docs("id_card", "contract", "deposit_receipt"))).toBe("other");
  });
});
