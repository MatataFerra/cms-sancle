"use client";

import Link from "next/link";
import { useState, useTransition, type SubmitEvent } from "react";

import { Button } from "@/components/ui/button";
import { Field, FormError, TextInput } from "@/components/ui/field";
import { createPropertyAction } from "@/data/server/membership-actions";
import { slugify } from "@/domain/property";
import { formText } from "@/lib/form";
import { routes } from "@/lib/routes";

export function NewPropertyForm() {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const slug = slugify(name);

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    start(async () => {
      // Redirects to the new calendar on success.
      const result = await createPropertyAction({
        name: formText(form, "name"),
        description: formText(form, "description"),
      });
      if (!result.ok) setError(result.error);
    });
  }

  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-4">
      <Field
        label="Nombre"
        hint={slug ? `Dirección: /propiedades/${slug}` : "Por ejemplo: Dúplex San Clemente"}
      >
        <TextInput
          name="name"
          required
          maxLength={80}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
          }}
        />
      </Field>
      <Field label="Descripción (opcional)" hint="Aparece debajo del nombre.">
        <TextInput name="description" maxLength={160} placeholder="Temporada 2026–27" />
      </Field>
      <p className="text-[13px] text-ink-3">
        Después le podés agregar una foto desde los ajustes de la propiedad.
      </p>
      {error && <FormError>{error}</FormError>}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" variant="ink" size="lg" disabled={pending}>
          {pending ? "Creando…" : "Crear propiedad"}
        </Button>
        <Link href={routes.properties()} className="self-center px-3 text-sm">
          Cancelar
        </Link>
      </div>
    </form>
  );
}
