"use client";

import Link from "next/link";
import { useState, useTransition, type ReactNode, type SubmitEvent } from "react";

import { ArrowRightIcon, CheckIcon, TrashIcon, UsersIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, FormError, TextInput } from "@/components/ui/field";
import { SectionCard } from "@/components/ui/section-card";
import { deletePropertyAction, updatePropertyAction } from "@/data/server/property-actions";
import { confirmsPropertyName } from "@/domain/property-delete";
import { useCan, useProperty } from "@/features/property/property-context";
import { cn } from "@/lib/cn";
import { formText } from "@/lib/form";
import { plural } from "@/lib/format";
import { hardNavigate } from "@/lib/navigate";
import { routes } from "@/lib/routes";

const SECTIONS = [
  { id: "datos", label: "Datos" },
  { id: "accesos", label: "Accesos" },
  { id: "borrar", label: "Borrar propiedad" },
] as const;

/** Owner-only settings of the current property, one card per topic. */
export function PropertySettingsScreen() {
  const { property } = useProperty();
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
    <div className="flex flex-col gap-8 pt-2">
      <div>
        <h1 className="font-display text-[34px] leading-[1.05] font-extrabold tracking-[-0.03em] sm:text-[44px]">
          Ajustes
        </h1>
        <p className="mt-2 text-base text-ink-3">
          Cómo se ve y quién gestiona {property.name}. Solo lo ven los propietarios.
        </p>
      </div>

      <div className="grid items-start gap-[22px] lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Secciones de ajustes" className="hidden lg:sticky lg:top-6 lg:block">
          <ul className="flex flex-col gap-0.5 border-l border-line">
            {SECTIONS.filter((s) => s.id !== "borrar" || canDelete).map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className={cn(
                    "-ml-px flex min-h-11 items-center border-l-2 border-transparent pl-4 text-sm font-medium text-ink-2 no-underline hover:border-line-strong hover:text-ink",
                    section.id === "borrar" && "text-danger-fg hover:border-danger/50",
                  )}
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-[22px]">
          <DetailsSection />
          <AccessSection />
          {canDelete && <DangerSection />}
        </div>
      </div>
    </div>
  );
}

/** A card with the topic on the left and its controls on the right (stacked on phones). */
function SettingsSection({
  id,
  title,
  description,
  tone = "default",
  children,
}: {
  id: string;
  title: string;
  description: ReactNode;
  tone?: "default" | "danger";
  children: ReactNode;
}) {
  return (
    <SectionCard
      id={id}
      aria-labelledby={`${id}-titulo`}
      className={cn(
        "grid scroll-mt-6 gap-5 p-[22px] sm:p-7 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)] md:gap-10",
        tone === "danger" && "border-danger/35",
      )}
    >
      <div>
        <h2
          id={`${id}-titulo`}
          className={cn(
            "font-display text-[20px] leading-tight font-extrabold",
            tone === "danger" && "text-danger-fg",
          )}
        >
          {title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-3">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </SectionCard>
  );
}

function DetailsSection() {
  const { property } = useProperty();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    setSaved(false);
    start(async () => {
      const result = await updatePropertyAction(property.id, {
        name: formText(form, "name"),
        description: formText(form, "description"),
      });
      if (result) setError(result);
      else setSaved(true);
    });
  }

  return (
    <SettingsSection
      id="datos"
      title="Datos"
      description="El nombre y la descripción aparecen en el encabezado y en tu lista de propiedades."
    >
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-4"
        onChange={() => {
          setSaved(false);
        }}
      >
        <Field label="Nombre">
          <TextInput name="name" required maxLength={80} defaultValue={property.name} />
        </Field>
        <Field label="Descripción (opcional)" hint="Aparece debajo del nombre.">
          <TextInput
            name="description"
            maxLength={160}
            defaultValue={property.description ?? ""}
            placeholder="Temporada 2026–27"
          />
        </Field>
        <Field
          label="Dirección"
          hint="No cambia al renombrar, así los links que ya compartiste siguen andando."
        >
          <span className="flex h-11 items-center truncate rounded-input border border-line-soft bg-subtle px-3.5 text-sm font-medium text-ink-3">
            /propiedades/{property.slug}
          </span>
        </Field>
        {error && <FormError>{error}</FormError>}
        <div className="flex items-center gap-3">
          <Button type="submit" variant="ink" disabled={pending}>
            {pending ? "Guardando…" : "Guardar cambios"}
          </Button>
          {saved && (
            <span role="status" className="flex items-center gap-1.5 text-sm text-ink-3">
              <CheckIcon size={16} className="text-positive-fg" />
              Guardado
            </span>
          )}
        </div>
      </form>
    </SettingsSection>
  );
}

function AccessSection() {
  const { property } = useProperty();
  const links = [
    {
      href: routes.members(property.slug),
      title: "Miembros e invitaciones",
      hint: `Quiénes gestionan ${property.name} y con qué rol.`,
    },
    {
      href: routes.team(),
      title: "Equipo",
      hint: "Dar o quitar acceso a varias de tus propiedades a la vez.",
    },
  ];
  return (
    <SettingsSection
      id="accesos"
      title="Accesos"
      description="Los administradores cargan reservas, gastos y contactos, pero no ven el resultado del mes ni pueden borrar."
    >
      <ul className="flex flex-col gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="group flex min-h-16 items-center gap-3.5 rounded-xl border border-line px-4 py-3 text-ink no-underline transition-colors hover:bg-hover"
            >
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-track"
              >
                <UsersIcon size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{link.title}</span>
                <span className="block text-[13px] text-ink-3">{link.hint}</span>
              </span>
              <ArrowRightIcon
                size={16}
                className="shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </Link>
          </li>
        ))}
      </ul>
    </SettingsSection>
  );
}

function DangerSection() {
  const { property, data } = useProperty();
  const [typed, setTyped] = useState("");
  const matches = confirmsPropertyName(typed, property.name);

  const losses = [
    plural(data.bookings.length, "reserva", "reservas"),
    plural(data.payments.length, "pago", "pagos"),
    plural(data.documents.length, "documento", "documentos"),
    plural(data.expenses.length, "gasto", "gastos"),
  ];

  return (
    <SettingsSection
      id="borrar"
      title="Borrar propiedad"
      tone="danger"
      description="No se puede deshacer. Nadie más va a poder verla. Tus contactos quedan en tu agenda para tus otras propiedades."
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-line-soft bg-subtle px-4 py-3.5">
          <p className="section-label text-ink-4">Se borra para siempre</p>
          <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm font-medium text-ink sm:grid-cols-4">
            {losses.map((loss) => (
              <li key={loss}>{loss}</li>
            ))}
          </ul>
          <p className="mt-2 text-[13px] text-ink-3">Y también sus miembros e invitaciones.</p>
        </div>
        <div>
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
            description={`Se borran ${losses.join(", ")}, sus miembros e invitaciones. Escribí el nombre de la propiedad para confirmar.`}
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
        </div>
      </div>
    </SettingsSection>
  );
}
