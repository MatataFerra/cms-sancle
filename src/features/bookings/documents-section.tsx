"use client";

import { useState, type DragEvent } from "react";

import {
  CameraIcon,
  CheckIcon,
  CloseIcon,
  ExclamationIcon,
  EyeIcon,
  UploadIcon,
} from "@/components/icons";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TogglePills } from "@/components/ui/toggle-pills";
import { useRepository } from "@/data/hooks";
import {
  documentChecklist,
  MAX_DOCUMENT_BYTES,
  MAX_DOCUMENTS_PER_UPLOAD,
  nextDocumentType,
} from "@/domain/documents";
import type { BookingDocument, DocumentType } from "@/domain/model";
import { ACCEPTED_DOCUMENT_MIME_TYPES } from "@/domain/vocabulary";
import { useCan, useOriginLabel } from "@/features/property/property-context";
import { cn } from "@/lib/cn";
import { formatFileSize } from "@/lib/format";
import { routes } from "@/lib/routes";
import { shrinkToJpeg } from "@/lib/shrink-image";

import { DocumentViewer } from "./document-viewer";

const TYPE_LABEL: Record<DocumentType, string> = {
  id_card: "DNI",
  contract: "Contrato",
  deposit_receipt: "Seña",
  other: "Otro",
};

const REQUIRED_LABEL: Record<Exclude<DocumentType, "other">, string> = {
  id_card: "DNI del titular",
  contract: "Contrato firmado",
  deposit_receipt: "Comprobante de seña",
};

const TYPE_OPTIONS = (Object.keys(TYPE_LABEL) as DocumentType[]).map((value) => ({
  value,
  label: TYPE_LABEL[value],
}));

const isPhoto = (doc: BookingDocument) => doc.contentType.startsWith("image/");

const openButton =
  "mt-2 inline-flex h-9 items-center gap-1.5 rounded-full border border-line-strong bg-card px-3.5 text-[13px] font-semibold text-ink no-underline transition-colors hover:bg-hover";

/** Bigger than a property photo: the small print of a DNI or contract has to stay readable. */
const CAMERA_PHOTO = { maxSide: 2000, quality: 0.75 };

export function DocumentsSection({
  bookingId,
  documents,
}: {
  bookingId: string;
  documents: readonly BookingDocument[];
}) {
  const repository = useRepository();
  const canUpload = useCan("document:upload");
  const canDelete = useCan("document:delete");
  const originOf = useOriginLabel();
  const [type, setType] = useState<DocumentType>(() => nextDocumentType(documents));
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [viewing, setViewing] = useState<string | null>(null);

  const checklist = documentChecklist(documents);
  const done = checklist.filter((item) => item.uploaded).length;

  async function addFiles(fileList: FileList | null) {
    const files = Array.from(fileList ?? []);
    if (files.length === 0 || uploading > 0) return;
    const problems: string[] = [];
    const accepted = files.filter((file) => {
      if (!(ACCEPTED_DOCUMENT_MIME_TYPES as readonly string[]).includes(file.type)) {
        problems.push(`${file.name}: solo PDF, JPG o PNG.`);
        return false;
      }
      if (file.size > MAX_DOCUMENT_BYTES) {
        problems.push(`${file.name}: pesa más de 10 MB.`);
        return false;
      }
      return true;
    });
    if (accepted.length > MAX_DOCUMENTS_PER_UPLOAD) {
      problems.push(`Subí hasta ${String(MAX_DOCUMENTS_PER_UPLOAD)} archivos por vez.`);
      accepted.splice(MAX_DOCUMENTS_PER_UPLOAD);
    }
    setError(problems.length > 0 ? problems.join(" ") : null);
    if (accepted.length === 0) return;

    await upload(type, accepted, problems);
  }

  async function upload(as: DocumentType, files: File[], problems: string[] = []) {
    setUploading(files.length);
    const result = await repository.uploadDocuments(bookingId, as, files);
    setUploading(0);
    if (!result.ok) {
      setError([...problems, result.error].join(" "));
      return;
    }
    setType(nextDocumentType([...documents, ...files.map(() => ({ type: as }))]));
  }

  /** A photo from the phone's camera, filed under the row it was taken from. */
  async function addPhoto(as: DocumentType, photo: File | undefined) {
    if (!photo || uploading > 0) return;
    setError(null);
    setUploading(1);
    let jpeg: Blob;
    try {
      jpeg = await shrinkToJpeg(photo, CAMERA_PHOTO);
    } catch {
      setUploading(0);
      setError("No pudimos leer esa foto. Probá sacarla de nuevo.");
      return;
    }
    // Cameras call every photo "image.jpg": number them, since a DNI takes front and back.
    const number = documents.filter((d) => d.type === as).length + 1;
    const name = `${TYPE_LABEL[as]} ${String(number)}.jpg`;
    await upload(as, [new File([jpeg], name, { type: jpeg.type })]);
  }

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    void addFiles(event.dataTransfer.files);
  }

  return (
    <div className="flex flex-col gap-3.5 p-[22px]">
      <div className="flex items-baseline justify-between">
        <h3 className="font-display text-lg font-bold">Documentación</h3>
        <span
          className={cn(
            "text-[13px] font-semibold",
            done === 3 ? "text-positive" : "text-warning-strong",
          )}
        >
          {done} de 3 listos
        </span>
      </div>

      <ul className="flex flex-col gap-1.5">
        {checklist.map((item) => (
          <li
            key={item.type}
            className={cn(
              "flex items-center gap-2.5 rounded-input px-2.5 py-2 text-sm",
              item.uploaded ? "bg-positive-bg/60" : "bg-warning-bg",
            )}
          >
            <span
              className={cn(
                "flex size-[22px] flex-none items-center justify-center rounded-full text-white",
                item.uploaded ? "bg-positive" : "bg-accent",
              )}
            >
              {item.uploaded ? <CheckIcon size={12} /> : <ExclamationIcon size={12} />}
            </span>
            <span className="flex-1 font-medium">{REQUIRED_LABEL[item.type]}</span>
            <span
              className={cn("text-xs", item.uploaded ? "text-positive" : "text-warning-strong")}
            >
              {item.uploaded ? "Cargado" : "Falta"}
            </span>
            {canUpload && (
              // Touch devices only: on a computer `capture` is ignored and this would be a
              // second file picker.
              <label
                className={cn(
                  "relative -my-2 -mr-1 hidden size-11 flex-none cursor-pointer items-center justify-center rounded-full text-ink transition-colors focus-within:outline-2 focus-within:outline-accent active:bg-hover pointer-coarse:flex",
                  uploading > 0 && "opacity-50",
                )}
              >
                <CameraIcon size={20} />
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  aria-label={`Sacar foto: ${REQUIRED_LABEL[item.type]}`}
                  disabled={uploading > 0}
                  className="absolute size-px opacity-0"
                  onChange={(event) => {
                    void addPhoto(item.type, event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </label>
            )}
          </li>
        ))}
      </ul>

      {canUpload && (
        <>
          <div>
            <div className="mb-2 text-[13px] text-ink-2">¿Qué vas a subir?</div>
            <TogglePills
              label="Tipo de documento"
              options={TYPE_OPTIONS}
              value={type}
              onChange={setType}
            />
          </div>
          <label
            onDragOver={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => {
              setDragging(false);
            }}
            onDrop={onDrop}
            className={cn(
              "relative flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border-2 border-dashed px-4 py-[22px] text-center transition-colors focus-within:outline-2 focus-within:outline-accent hover:border-positive hover:bg-selected",
              dragging ? "border-positive bg-selected" : "border-dropzone bg-subtle",
            )}
          >
            <UploadIcon size={22} className="text-positive" />
            <span className="text-sm font-semibold text-ink" aria-live="polite">
              {uploading > 0
                ? `Subiendo ${String(uploading)} ${uploading === 1 ? "archivo" : "archivos"}…`
                : "Arrastrá o elegí archivos"}
            </span>
            <span className="text-xs text-ink-4">
              Se guardan como “{TYPE_LABEL[type]}” · PDF, JPG o PNG · hasta 10 MB
            </span>
            <input
              type="file"
              multiple
              disabled={uploading > 0}
              accept=".pdf,.jpg,.jpeg,.png"
              className="absolute size-px opacity-0"
              onChange={(event) => {
                void addFiles(event.target.files);
                event.target.value = "";
              }}
            />
          </label>
          {error && (
            <p role="alert" className="text-[13px] text-danger-fg">
              {error}
            </p>
          )}
        </>
      )}

      {documents.length > 0 && (
        <ul className="flex flex-col gap-2">
          {documents.map((doc) => {
            const ext = (doc.fileName.split(".").pop() ?? "").toUpperCase().slice(0, 4);
            const isPdf = ext === "PDF";
            const photo = isPhoto(doc);
            return (
              <li
                key={doc.id}
                className="flex items-center gap-3 rounded-xl border border-track px-3 py-2.5"
              >
                <span
                  className={cn(
                    "flex h-11 w-[38px] flex-none items-end justify-center rounded-lg pb-1.5 text-[10px] font-bold tracking-[0.04em]",
                    isPdf ? "bg-danger-bg text-danger-fg" : "bg-positive-bg text-positive-fg",
                  )}
                >
                  {ext}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">
                    {doc.fileName}
                  </span>
                  <span className="mt-0.5 block text-xs text-ink-4">
                    {[TYPE_LABEL[doc.type], formatFileSize(doc.size), originOf(doc.id, "short")]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  {photo ? (
                    <button
                      type="button"
                      aria-label={`Vista previa de ${doc.fileName}`}
                      onClick={() => {
                        setViewing(doc.id);
                      }}
                      className={openButton}
                    >
                      <EyeIcon size={16} /> Vista previa
                    </button>
                  ) : (
                    // Phones can't draw a PDF inside the page: it opens in the browser's viewer.
                    <a
                      href={routes.document(doc.id)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`Abrir ${doc.fileName} en otra pestaña`}
                      className={openButton}
                    >
                      Abrir PDF
                    </a>
                  )}
                </span>
                {canDelete && (
                  <ConfirmDialog
                    trigger={
                      <button
                        type="button"
                        aria-label={`Quitar ${doc.fileName}`}
                        className="flex size-11 items-center justify-center rounded-input text-ink-3 hover:bg-hover"
                      >
                        <CloseIcon size={16} />
                      </button>
                    }
                    title="¿Borrar el documento?"
                    description="Se borra el archivo guardado. No se puede recuperar."
                    details={
                      <>
                        <div className="truncate font-semibold">{doc.fileName}</div>
                        <div className="text-[13px] text-ink-3">
                          {TYPE_LABEL[doc.type]} · {formatFileSize(doc.size)}
                        </div>
                      </>
                    }
                    confirmLabel="Borrar documento"
                    pendingLabel="Borrando…"
                    onConfirm={() => repository.removeDocument(doc.id)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      <DocumentViewer photos={documents.filter(isPhoto)} openId={viewing} onChange={setViewing} />
    </div>
  );
}
