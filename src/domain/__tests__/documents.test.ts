import { describe, expect, it } from "vitest";

import {
  detectContentType,
  documentChecklist,
  documentStorageKey,
  pendingUploadKey,
  inlineContentDisposition,
  isDocumentationComplete,
  MAX_DOCUMENT_BYTES,
  missingDocumentTypes,
  nextDocumentType,
} from "../documents";
import { documentUploadSchema } from "../document-upload";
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

describe("document uploads", () => {
  const valid = {
    type: "id_card",
    fileName: "DNI Ana.pdf",
    size: 1000,
    contentType: "application/pdf",
  };

  it("accepts a PDF, JPG or PNG up to 10 MB", () => {
    expect(documentUploadSchema.safeParse(valid).success).toBe(true);
    expect(documentUploadSchema.safeParse({ ...valid, size: MAX_DOCUMENT_BYTES + 1 }).success).toBe(
      false,
    );
    expect(documentUploadSchema.safeParse({ ...valid, contentType: "text/html" }).success).toBe(
      false,
    );
    expect(documentUploadSchema.safeParse({ ...valid, size: 0 }).success).toBe(false);
  });

  it.each(["../x.pdf", "a/b.pdf", "a\\b.pdf", "a\nb.pdf"])(
    "rejects the file name %j",
    (fileName) => {
      expect(documentUploadSchema.safeParse({ ...valid, fileName }).success).toBe(false);
    },
  );

  it("builds keys from ids only", () => {
    expect(documentStorageKey("p1", "b1", "d1")).toBe("properties/p1/bookings/b1/d1");
    expect(pendingUploadKey("p1", "b1", "d1")).toBe("pending/properties/p1/bookings/b1/d1");
  });
});

describe("detectContentType", () => {
  const bytes = (...b: number[]) => new Uint8Array([...b, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, 8));
  it("recognizes PDF, PNG and JPEG signatures", () => {
    expect(detectContentType(new TextEncoder().encode("%PDF-1.7"))).toBe("application/pdf");
    expect(detectContentType(bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe(
      "image/png",
    );
    expect(detectContentType(bytes(0xff, 0xd8, 0xff, 0xe0))).toBe("image/jpeg");
  });

  it("rejects anything else, like HTML renamed to .pdf", () => {
    expect(detectContentType(new TextEncoder().encode("<html><s"))).toBeNull();
    expect(detectContentType(new Uint8Array())).toBeNull();
  });
});

describe("inlineContentDisposition", () => {
  it("keeps the UTF-8 name and an ASCII fallback without quotes", () => {
    expect(inlineContentDisposition('Señá "1".pdf')).toBe(
      `inline; filename="Se__ _1_.pdf"; filename*=UTF-8''Se%C3%B1%C3%A1%20%221%22.pdf`,
    );
  });
});
