"use client";

import { useState, useTransition, type SubmitEvent } from "react";

import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { PasswordField } from "@/components/ui/password-field";
import { choosePasswordAction } from "@/data/server/password-actions";
import { MIN_PASSWORD } from "@/domain/account";
import { formText } from "@/lib/form";
import { hardNavigate } from "@/lib/navigate";

export function ChoosePassword({ next }: { next: string }) {
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const password = formText(form, "password");
    if (password !== formText(form, "repeat")) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setError(null);
    start(async () => {
      const result = await choosePasswordAction(password);
      if (result.ok) hardNavigate(next);
      else setError(result.error);
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <PasswordField
        label="Contraseña"
        hint={`Al menos ${String(MIN_PASSWORD)} caracteres.`}
        name="password"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        required
      />
      <PasswordField
        label="Repetila"
        name="repeat"
        autoComplete="new-password"
        minLength={MIN_PASSWORD}
        required
      />
      {error && <FormError>{error}</FormError>}
      <Button type="submit" variant="ink" size="lg" disabled={pending}>
        {pending ? "Guardando…" : "Guardar y entrar"}
      </Button>
    </form>
  );
}
