"use client";

import { useState } from "react";

import { TrashIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { TextInput } from "@/components/ui/field";
import { SectionCard } from "@/components/ui/section-card";
import { deletePropertyAction } from "@/data/server/property-actions";
import { confirmsPropertyName } from "@/domain/property-delete";
import { useCan, useProperty } from "@/features/property/property-context";
import { hardNavigate } from "@/lib/navigate";
import { routes } from "@/lib/routes";

/** Owner-only settings of the current property. */
export function PropertySettingsScreen() {
  const canEdit = useCan("property:update");
  const canDelete = useCan("property:delete");

  if (!canEdit) {
    return (
      <SectionCard className="p-[22px] text-sm text-ink-3">
        Solo los propietarios pueden cambiar los ajustes de la propiedad.
      </SectionCard>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[720px] flex-col gap-[22px]">
      <h1 className="font-display text-[28px] leading-tight font-extrabold tracking-[-0.02em]">
        Ajustes de la propiedad
      </h1>
      {canDelete && <DangerZone />}
    </div>
  );
}

function DangerZone() {
  const { property } = useProperty();
  const [typed, setTyped] = useState("");
  const matches = confirmsPropertyName(typed, property.name);

  return (
    <SectionCard aria-labelledby="zona-peligro" className="border-danger/40 p-[22px]">
      <h2 id="zona-peligro" className="font-display text-[20px] font-extrabold">
        Borrar propiedad
      </h2>
      <p className="mt-1 mb-4 text-sm text-ink-3">
        Se borran para siempre sus reservas, pagos, documentos, gastos, miembros e invitaciones.
        Nadie más va a poder verla. Tus contactos quedan en tu agenda.
      </p>
      <ConfirmDialog
        trigger={
          <Button
            variant="danger"
            className="border border-danger/40"
            onClick={() => {
              setTyped("");
            }}
          >
            <TrashIcon size={16} />
            Borrar propiedad
          </Button>
        }
        title={`¿Borrar ${property.name}?`}
        description="No se puede deshacer. Escribí el nombre de la propiedad para confirmar."
        details={
          <label className="flex flex-col gap-1.5">
            <span className="text-[13px] text-ink-3">
              Escribí <strong className="text-ink">{property.name}</strong>
            </span>
            <TextInput
              value={typed}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => {
                setTyped(event.target.value);
              }}
            />
          </label>
        }
        confirmLabel="Borrar para siempre"
        pendingLabel="Borrando…"
        confirmDisabled={!matches}
        onConfirm={async () => {
          const error = await deletePropertyAction(property.id, typed);
          // A full load: every cached view of this property is gone with it.
          if (!error) hardNavigate(routes.properties());
          return error;
        }}
      />
    </SectionCard>
  );
}
