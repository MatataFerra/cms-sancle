"use client";

import Link from "next/link";
import { useState } from "react";

import { useLocalDataReady, useMyProperties } from "@/data/hooks";
import { upcomingStays } from "@/domain/booking";
import { useLocalStore } from "@/data/local/store";
import { todayInArgentina } from "@/lib/dates";
import { plural } from "@/lib/format";
import { routes } from "@/lib/routes";

export function PropertiesList() {
  const ready = useLocalDataReady();
  if (!ready) {
    return (
      <div
        className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3.5"
        aria-busy="true"
      >
        {[0, 1].map((i) => (
          <div key={i} className="h-[104px] animate-pulse rounded-card bg-track" />
        ))}
      </div>
    );
  }
  return <HydratedList />;
}

function HydratedList() {
  const properties = useMyProperties();
  const bookings = useLocalStore((s) => s.bookings);
  const contacts = useLocalStore((s) => s.contacts);
  const [today] = useState(todayInArgentina);

  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3.5">
      {properties.map((property) => {
        const upcoming = upcomingStays(
          bookings.filter((b) => b.propertyId === property.id),
          today,
        ).length;
        const contactCount = contacts.filter((c) => c.propertyId === property.id).length;
        return (
          <li key={property.id}>
            <Link
              href={routes.calendar(property.slug)}
              className="flex h-full flex-col gap-1 rounded-card border border-line bg-card p-5 text-ink no-underline transition-colors hover:bg-hover"
            >
              <span className="font-display text-xl font-bold tracking-[-0.02em]">
                {property.name}
              </span>
              <span className="text-sm text-ink-3">
                {plural(upcoming, "reserva próxima", "reservas próximas")} ·{" "}
                {plural(contactCount, "contacto", "contactos")}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
