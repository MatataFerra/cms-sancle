"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useRef, useState, useTransition, type ReactElement, type ReactNode } from "react";

import { TrashIcon } from "@/components/icons";
import { cn } from "@/lib/cn";

import { Button } from "./button";
import { FormError } from "./field";

/**
 * Confirmation for something that can't be undone. It opens from `trigger`, runs `onConfirm`
 * itself (showing `pendingLabel` meanwhile) and stays open with the message if the action
 * returns an error, so nothing fails silently. Escape or Cancelar backs out; focus starts on
 * Cancelar, the safe choice.
 */
export function ConfirmDialog({
  trigger,
  title,
  description,
  details,
  confirmLabel,
  pendingLabel,
  confirmDisabled = false,
  onConfirm,
}: {
  /** The button that opens it (rendered as the trigger). */
  trigger: ReactElement;
  title: string;
  description: ReactNode;
  /** What exactly goes away, e.g. the person or the file, shown in a quiet box. */
  details?: ReactNode;
  confirmLabel: string;
  pendingLabel?: string;
  /** Keeps the confirm button off until the caller is satisfied (e.g. a typed name). */
  confirmDisabled?: boolean;
  /** Resolves to an error message to keep the dialog open, or nothing when it worked. */
  onConfirm: () => unknown;
}) {
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(next) => {
        if (pending) return;
        setOpen(next);
        if (next) setError(null);
      }}
    >
      <AlertDialog.Trigger render={trigger} />
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-scrim backdrop-blur-[2px] transition-opacity duration-200 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0 motion-reduce:transition-none" />
        <AlertDialog.Viewport className="fixed inset-0 z-50 flex items-end justify-center p-3 sm:items-center sm:p-6">
          <AlertDialog.Popup
            initialFocus={cancelRef}
            className={cn(
              "w-full max-w-[420px] overflow-hidden rounded-card border border-line bg-card text-ink shadow-dock outline-none",
              "transition-[opacity,transform] duration-200 ease-out data-[ending-style]:translate-y-2 data-[ending-style]:opacity-0 data-[starting-style]:translate-y-2 data-[starting-style]:opacity-0 motion-reduce:transition-none",
            )}
          >
            <div className="flex flex-col gap-4 p-6">
              <span
                aria-hidden="true"
                className="flex size-11 items-center justify-center rounded-full bg-danger-bg text-danger-fg"
              >
                <TrashIcon size={20} />
              </span>
              <div className="flex flex-col gap-1.5">
                <AlertDialog.Title className="font-display text-[22px] leading-tight font-extrabold tracking-[-0.01em]">
                  {title}
                </AlertDialog.Title>
                <AlertDialog.Description className="text-sm leading-relaxed text-ink-3">
                  {description}
                </AlertDialog.Description>
              </div>
              {details && (
                <div className="rounded-xl border border-line-soft bg-subtle px-3.5 py-3 text-sm">
                  {details}
                </div>
              )}
              {error && <FormError>{error}</FormError>}
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-line-soft bg-subtle px-6 py-4 sm:flex-row sm:justify-end">
              <AlertDialog.Close
                disabled={pending}
                render={
                  <Button
                    ref={cancelRef}
                    variant="outline"
                    size="lg"
                    className="sm:h-11 sm:text-sm"
                  >
                    Cancelar
                  </Button>
                }
              />
              <Button
                variant="destructive"
                size="lg"
                className="sm:h-11 sm:text-sm"
                disabled={pending || confirmDisabled}
                onClick={() => {
                  start(async () => {
                    let result: unknown;
                    try {
                      result = await onConfirm();
                    } catch {
                      result = "No pudimos completarlo. Probá de nuevo.";
                    }
                    if (typeof result === "string" && result) {
                      setError(result);
                      return;
                    }
                    setOpen(false);
                  });
                }}
              >
                {pending ? (pendingLabel ?? "Un momento…") : confirmLabel}
              </Button>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
