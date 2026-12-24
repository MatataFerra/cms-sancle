"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useEffect, useRef, useState, type RefObject } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/cn";

import { fetchReport } from "./fetch-report";

/** Long enough to be read as "working", even when the report is ready at once. */
const MIN_LOADING_MS = 700;
/** How long the check stays before the dialog closes by itself. */
const DONE_MS = 1800;

type Status = "loading" | "done" | "error";
type Download = { href: string; status: Status; message: string };

const TITLE: Record<Status, string> = {
  loading: "Generando el reporte",
  done: "¡Listo!",
  error: "No pudimos bajarlo",
};

/** Downloads a report while telling how it goes; `dialog` goes next to whatever starts it. */
export function useReportDownload() {
  // Kept after closing, so the content doesn't vanish while the dialog fades out.
  const [download, setDownload] = useState<Download | null>(null);
  const [open, setOpen] = useState(false);
  const request = useRef<AbortController | null>(null);
  const closing = useRef<ReturnType<typeof setTimeout>>(undefined);

  function stop() {
    request.current?.abort();
    clearTimeout(closing.current);
  }
  useEffect(() => stop, []);

  async function start(href: string) {
    stop();
    const controller = new AbortController();
    request.current = controller;
    setDownload({ href, status: "loading", message: "Tarda unos segundos." });
    setOpen(true);
    const [result] = await Promise.all([
      fetchReport(href, controller.signal),
      new Promise((resolve) => setTimeout(resolve, MIN_LOADING_MS)),
    ]);
    if (controller.signal.aborted) return;
    if (!result.ok) {
      setDownload({ href, status: "error", message: result.message });
      return;
    }
    saveFile(result.file, result.name);
    setDownload({ href, status: "done", message: "Buscalo en tus descargas." });
    closing.current = setTimeout(() => {
      setOpen(false);
    }, DONE_MS);
  }

  function close() {
    stop();
    setOpen(false);
  }

  return { download, open, start, close };
}

function saveFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // Some phones read the file a while after the click.
  setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);
}

export function DownloadStatusDialog({
  download,
  open,
  start,
  close,
  finalFocus,
}: ReturnType<typeof useReportDownload> & { finalFocus: RefObject<HTMLButtonElement | null> }) {
  if (!download) return null;
  const { status, message, href } = download;
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-scrim backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center p-6">
          <Dialog.Popup
            finalFocus={finalFocus}
            className="w-full max-w-[320px] overflow-hidden rounded-card border border-line bg-card text-ink shadow-dock transition-[opacity,scale] duration-200 ease-out outline-none data-[ending-style]:scale-[0.96] data-[ending-style]:opacity-0 data-[starting-style]:scale-[0.96] data-[starting-style]:opacity-0 motion-reduce:transition-none"
          >
            <div aria-hidden="true" className="lifeguard-stripe" />
            <div className="flex flex-col items-center gap-4 px-6 pt-7 pb-5 text-center">
              <StatusRing status={status} />
              <div role="status" className="flex flex-col gap-1">
                <Dialog.Title className="font-display text-xl leading-tight font-extrabold tracking-[-0.01em]">
                  {TITLE[status]}
                </Dialog.Title>
                {/* Room for two lines, so an error doesn't change the dialog's size. */}
                <Dialog.Description className="min-h-[46px] text-sm leading-relaxed text-ink-3">
                  {message}
                </Dialog.Description>
              </div>
              <div className="flex w-full gap-2">
                <Dialog.Close
                  render={
                    <Button variant="outline" className="flex-1">
                      {status === "loading" ? "Cancelar" : "Cerrar"}
                    </Button>
                  }
                />
                {status === "error" && (
                  <Button
                    variant="ink"
                    className="flex-1"
                    onClick={() => {
                      void start(href);
                    }}
                  >
                    Reintentar
                  </Button>
                )}
              </div>
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const draw = "transition-[stroke-dashoffset,opacity] ease-out motion-reduce:transition-none";

/** A spinning arc that closes into a full ring, where a check (or an exclamation) is drawn. */
function StatusRing({ status }: { status: Status }) {
  const loading = status === "loading";
  const mark = (shown: boolean) => ({
    pathLength: 1,
    strokeDasharray: 1,
    strokeDashoffset: shown ? 0 : 1,
    className: cn(draw, shown ? "delay-200 duration-300" : "opacity-0 duration-0"),
  });
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      stroke="currentColor"
      strokeWidth={5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={cn(
        "size-16 transition-colors duration-300 motion-reduce:transition-none",
        status === "loading" && "text-accent",
        status === "done" && "text-positive",
        status === "error" && "text-danger",
      )}
    >
      <circle cx="32" cy="32" r="28" className="stroke-track" />
      {/* It keeps turning once closed: a full ring looks still, so there's no jump to hide. */}
      <circle
        cx="32"
        cy="32"
        r="28"
        pathLength={1}
        strokeDasharray={1}
        strokeDashoffset={loading ? 0.72 : 0}
        className={cn(draw, "origin-center animate-spin duration-300 motion-reduce:animate-none")}
      />
      <path d="M20 33l8.5 8.5L45 24" {...mark(status === "done")} />
      <path d="M32 19v16M32 44v.01" {...mark(status === "error")} />
    </svg>
  );
}
