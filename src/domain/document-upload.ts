import { z } from "zod";

import { MAX_DOCUMENT_BYTES, MAX_DOCUMENTS_PER_UPLOAD } from "./documents";
import { documentContentTypeSchema, documentTypeSchema } from "./model";

/** What the browser declares before uploading; the server re-checks the stored bytes. */
export const documentUploadSchema = z.object({
  type: documentTypeSchema,
  fileName: z
    .string()
    .trim()
    .min(1)
    .max(200)
    // No path separators or control characters: it's only shown and used as a download name.
    .refine((name) => !/[\\/\u0000-\u001f\u007f]/.test(name), "Nombre de archivo inválido."),
  size: z
    .int()
    .min(1, "El archivo está vacío.")
    .max(MAX_DOCUMENT_BYTES, "Cada archivo puede pesar hasta 10 MB."),
  contentType: documentContentTypeSchema,
});
export type DocumentUpload = z.infer<typeof documentUploadSchema>;

export const documentUploadsSchema = z
  .array(documentUploadSchema)
  .min(1)
  .max(
    MAX_DOCUMENTS_PER_UPLOAD,
    `Subí hasta ${String(MAX_DOCUMENTS_PER_UPLOAD)} archivos por vez.`,
  );
