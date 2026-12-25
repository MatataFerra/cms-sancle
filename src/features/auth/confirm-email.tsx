"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { confirmEmailAction } from "@/data/server/confirm-email-actions";
import { hardNavigate } from "@/lib/navigate";

/** A button, not automatic on load: mail scanners open links, and so does a tricked user. */
export function ConfirmEmail({ token, next }: { token: string; next: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="flex flex-col gap-3">
      {error && <FormError>{error}</FormError>}
      <Button
        variant="ink"
        size="lg"
        disabled={pending}
        onClick={() => {
          setError(null);
          start(async () => {
            const result = await confirmEmailAction(token);
            if (result.ok) hardNavigate(next);
            else setError(result.error);
          });
        }}
      >
        {pending ? "Confirmando…" : "Confirmar y entrar"}
      </Button>
    </div>
  );
}
