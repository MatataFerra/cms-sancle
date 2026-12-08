import Link from "next/link";
import { redirect } from "next/navigation";

import { buttonClass } from "@/components/ui/button";
import { listMyProperties } from "@/data/server/queries";
import { plural } from "@/lib/format";
import { routes } from "@/lib/routes";

import { LoadSampleDataButton } from "./load-sample-data-button";

export async function PropertiesList() {
  const properties = await listMyProperties();
  // With a single property there's nothing to choose: go straight to its calendar.
  const only = properties.length === 1 ? properties[0] : undefined;
  if (only) redirect(routes.calendar(only.slug));

  if (properties.length === 0) {
    return (
      <div className="flex flex-col items-start gap-4 rounded-card border border-dashed border-line-strong p-6">
        <div>
          <p className="font-display text-xl font-bold">Todavía no tenés propiedades</p>
          <p className="mt-1 text-sm text-ink-3">
            Creá la primera para empezar a cargar reservas, o esperá la invitación de un
            propietario.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={routes.newProperty()} className={buttonClass({ variant: "ink" })}>
            Crear propiedad
          </Link>
          {process.env.NODE_ENV !== "production" && <LoadSampleDataButton />}
        </div>
      </div>
    );
  }

  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3.5">
      {properties.map((property) => (
        <li key={property.id}>
          <Link
            href={routes.calendar(property.slug)}
            className="flex h-full flex-col gap-1 rounded-card border border-line bg-card p-5 text-ink no-underline transition-colors hover:bg-hover"
          >
            <span className="font-display text-xl font-bold tracking-[-0.02em]">
              {property.name}
            </span>
            <span className="text-sm text-ink-3">
              {plural(property.upcomingStays, "reserva próxima", "reservas próximas")} ·{" "}
              {plural(property.contacts, "contacto", "contactos")}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function PropertiesListFallback() {
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3.5" aria-busy="true">
      {[0, 1].map((i) => (
        <div key={i} className="h-[104px] animate-pulse rounded-card bg-track" />
      ))}
    </div>
  );
}
