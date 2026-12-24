"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useRef, useState, type MouseEvent, type TouchEvent } from "react";

import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from "@/components/icons";
import type { BookingDocument } from "@/domain/model";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";

const ZOOM = 2.5;
/** Horizontal travel, in px, that counts as a swipe to the next photo. */
const SWIPE = 50;

const roundButton =
  "flex size-11 shrink-0 items-center justify-center rounded-full bg-track text-ink hover:bg-hover";

/**
 * Shows a booking's photos over the page, so phones don't leave the app for a new tab.
 * Only images: browsers on phones can't draw a PDF inside a page.
 */
export function DocumentViewer({
  photos,
  openId,
  onChange,
}: {
  photos: readonly BookingDocument[];
  /** The photo on screen, or null when closed. */
  openId: string | null;
  onChange: (id: string | null) => void;
}) {
  // The last photo stays drawn while the dialog fades out, when `openId` is already null.
  const [shownId, setShownId] = useState(openId);
  if (openId !== null && openId !== shownId) setShownId(openId);
  const index = photos.findIndex((p) => p.id === shownId);
  const photo = photos[index];
  const go = (step: number) => {
    const next = photos[index + step];
    if (next) onChange(next.id);
  };

  return (
    <Dialog.Root
      open={openId !== null && photo !== undefined}
      onOpenChange={(open) => {
        if (!open) onChange(null);
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-scrim backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <Dialog.Viewport className="fixed inset-0 z-50 flex items-center justify-center sm:p-6">
          <Dialog.Popup
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft") go(-1);
              if (event.key === "ArrowRight") go(1);
            }}
            className={cn(
              "flex size-full flex-col overflow-hidden bg-card pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-ink outline-none sm:h-[88dvh] sm:max-w-[960px] sm:rounded-card sm:border sm:border-line sm:shadow-dock",
              // Zooms in: the fade ends well before the growth, so the growth is what you see.
              "[transition:opacity_100ms_ease-out,scale_300ms_cubic-bezier(0.4,0,0.2,1)] data-[ending-style]:scale-[0.92] data-[ending-style]:opacity-0 data-[ending-style]:[transition-duration:160ms] data-[starting-style]:scale-[0.86] data-[starting-style]:opacity-0 motion-reduce:[transition:none]",
            )}
          >
            {photo && (
              <>
                <div className="flex items-center gap-3 border-b border-line-soft py-2 pr-2 pl-4">
                  <Dialog.Title className="min-w-0 flex-1 truncate text-sm font-semibold">
                    {photo.fileName}
                  </Dialog.Title>
                  <Dialog.Close aria-label="Cerrar" className={roundButton}>
                    <CloseIcon size={18} />
                  </Dialog.Close>
                </div>
                <Photo key={photo.id} photo={photo} onSwipe={go} />
                {photos.length > 1 && (
                  <div className="flex items-center justify-center gap-4 border-t border-line-soft py-2">
                    <button
                      type="button"
                      aria-label="Foto anterior"
                      disabled={index === 0}
                      onClick={() => {
                        go(-1);
                      }}
                      className={cn(roundButton, "disabled:opacity-40")}
                    >
                      <ChevronLeftIcon />
                    </button>
                    <span
                      className="min-w-14 text-center text-[13px] text-ink-3"
                      aria-live="polite"
                    >
                      {index + 1} de {photos.length}
                    </span>
                    <button
                      type="button"
                      aria-label="Foto siguiente"
                      disabled={index === photos.length - 1}
                      onClick={() => {
                        go(1);
                      }}
                      className={cn(roundButton, "disabled:opacity-40")}
                    >
                      <ChevronRightIcon />
                    </button>
                  </div>
                )}
              </>
            )}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Fits the photo on screen; a tap zooms in where it landed, and then it scrolls like a page. */
function Photo({ photo, onSwipe }: { photo: BookingDocument; onSwipe: (step: number) => void }) {
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [zoomed, setZoomed] = useState(false);
  const frame = useRef<HTMLDivElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  function toggleZoom(event: MouseEvent<HTMLButtonElement>) {
    const box = frame.current;
    setZoomed(!zoomed);
    if (zoomed || !box) return;
    const rect = box.getBoundingClientRect();
    // From the keyboard there's no pointer position: zoom into the center.
    const fromKeyboard = event.detail === 0;
    const x = fromKeyboard ? rect.width / 2 : event.clientX - rect.left;
    const y = fromKeyboard ? rect.height / 2 : event.clientY - rect.top;
    // Once the bigger photo is laid out, keep the tapped point under the finger.
    requestAnimationFrame(() => {
      box.scrollTo(x * ZOOM - x, y * ZOOM - y);
    });
  }

  function onTouchStart(event: TouchEvent) {
    const touch = event.touches[0];
    // Two fingers are a pinch, not a swipe.
    touchStart.current =
      touch && event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
  }

  function onTouchEnd(event: TouchEvent) {
    const start = touchStart.current;
    const touch = event.changedTouches[0];
    touchStart.current = null;
    if (!start || !touch || zoomed) return;
    const dx = touch.clientX - start.x;
    if (Math.abs(dx) < SWIPE || Math.abs(dx) < Math.abs(touch.clientY - start.y)) return;
    onSwipe(dx < 0 ? 1 : -1);
  }

  if (status === "error") {
    return (
      <p role="alert" className="flex flex-1 items-center justify-center p-6 text-sm text-ink-3">
        No pudimos mostrar esta foto. Cerrá y probá de nuevo.
      </p>
    );
  }
  return (
    <div
      ref={frame}
      onTouchStart={onTouchStart}
      onTouchEnd={onTouchEnd}
      aria-busy={status === "loading"}
      className={cn(
        "relative min-h-0 flex-1 overscroll-contain bg-page",
        zoomed ? "overflow-auto" : "overflow-hidden",
      )}
    >
      {status === "loading" && (
        <span className="absolute inset-0 flex animate-pulse items-center justify-center text-sm text-ink-4">
          Cargando…
        </span>
      )}
      <button
        type="button"
        aria-label={zoomed ? "Alejar" : "Ampliar"}
        onClick={toggleZoom}
        className={cn("block", zoomed ? "cursor-zoom-out" : "size-full cursor-zoom-in")}
        style={
          zoomed ? { width: `${String(ZOOM * 100)}%`, height: `${String(ZOOM * 100)}%` } : undefined
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- private, behind a signed URL */}
        <img
          src={routes.document(photo.id)}
          alt={photo.fileName}
          draggable={false}
          onLoad={() => {
            setStatus("ready");
          }}
          onError={() => {
            setStatus("error");
          }}
          className={cn(
            "size-full object-contain transition-opacity duration-200 ease-out motion-reduce:transition-none",
            status === "loading" && "opacity-0",
          )}
        />
      </button>
    </div>
  );
}
