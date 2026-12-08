import Link from "next/link";
import { redirect } from "next/navigation";

import { buttonClass } from "@/components/ui/button";
import { listMyProperties } from "@/data/server/queries";
import { todayInArgentina } from "@/lib/dates";
import { routes } from "@/lib/routes";

import { LoadSampleDataButton } from "./load-sample-data-button";
import { PropertyCard } from "./property-card";

export async function PropertiesList() {
  const properties = await listMyProperties();
  const today = todayInArgentina();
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
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-6">
      {properties.map((property) => (
        <li key={property.id}>
          <PropertyCard property={property} today={today} />
        </li>
      ))}
    </ul>
  );
}

export function PropertiesListFallback() {
  return (
    <div
      className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,340px),1fr))] gap-6"
      aria-busy="true"
    >
      {[0, 1].map((i) => (
        <div key={i} className="h-[332px] animate-pulse rounded-card bg-track" />
      ))}
    </div>
  );
}
