import type { Metadata } from "next";
import Link from "next/link";

import { Logo } from "@/components/shell/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { PLACEHOLDER_PROPERTIES } from "@/data/placeholder-properties";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Propiedades" };

export default function PropertiesPage() {
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col gap-6 px-4 py-6 sm:px-8">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Logo />
          <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em]">
            Tus propiedades
          </h1>
        </div>
        <ThemeToggle />
      </header>

      <ul className="grid grid-cols-[repeat(auto-fill,minmax(280px,1fr))] gap-3.5">
        {PLACEHOLDER_PROPERTIES.map((property) => (
          <li key={property.slug}>
            <Link
              href={routes.calendar(property.slug)}
              className="flex h-full flex-col gap-1 rounded-card border border-line bg-card p-5 text-ink no-underline transition-colors hover:bg-hover"
            >
              <span className="font-display text-xl font-bold tracking-[-0.02em]">
                {property.name}
              </span>
              <span className="text-sm text-ink-3">
                {property.counts.upcoming} reservas próximas · {property.counts.contacts} contactos
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
