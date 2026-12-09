"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button, buttonClass } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import {
  cancelPasswordChangeAction,
  confirmPasswordChangeAction,
} from "@/data/server/password-actions";
import { routes } from "@/lib/routes";

/** A button, not an automatic change on load: mail scanners open links on their own. */
export function ConfirmPasswordChange({ code }: { code: string }) {
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  if (done) {
    return (
      <div className="flex flex-col gap-4">
        <p role="status" className="rounded-xl bg-positive-bg px-4 py-3.5 text-sm text-positive-fg">
          Listo, cambiaste tu contraseña. Cerramos tu sesión en los otros dispositivos.
        </p>
        <Link href={routes.properties()} className={buttonClass({ variant: "ink", size: "lg" })}>
          Ir a tus propiedades
        </Link>
      </div>
    );
  }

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
            const result = await confirmPasswordChangeAction(code);
            if (result.ok) setDone(true);
            else setError(result.error);
          });
        }}
      >
        {pending ? "Confirmando…" : "Confirmar el cambio"}
      </Button>
      <Button
        variant="ghost"
        size="lg"
        disabled={pending}
        onClick={() => {
          start(async () => {
            await cancelPasswordChangeAction();
            router.push(routes.account());
          });
        }}
      >
        No fui yo, cancelar
      </Button>
    </div>
  );
}
