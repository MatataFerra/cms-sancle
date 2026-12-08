"use client";

import Link from "next/link";

import { ThemeToggle } from "@/components/theme/theme-toggle";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";

import { Logo } from "./logo";
import { useShellContext, type Section } from "./use-shell-context";

export function PropertyHeader() {
  const { property, section, month } = useShellContext();

  const tabs: {
    id: Section;
    label: string;
    shortLabel: string;
    href: string;
    count: number;
  }[] = [
    {
      id: "calendario",
      label: "Calendario",
      shortLabel: "Calendario",
      href: routes.calendar(property.slug, month),
      count: property.counts.upcoming,
    },
    {
      id: "gastos",
      label: "Gastos y roturas",
      shortLabel: "Gastos",
      href: routes.expenses(property.slug, month),
      count: property.counts.pendingExpenses,
    },
    {
      id: "contactos",
      label: "Contactos",
      shortLabel: "Contactos",
      href: routes.contacts(property.slug),
      count: property.counts.contacts,
    },
  ];

  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <Link
        href={routes.properties()}
        className="order-1 flex min-w-0 flex-1 items-center gap-3.5 rounded-card-sm text-ink no-underline sm:flex-none"
      >
        <Logo />
        <div>
          <div className="font-display text-2xl leading-tight font-extrabold tracking-[-0.02em]">
            {property.name}
          </div>
          <div className="mt-0.5 text-[13px] text-ink-3">{property.subtitle}</div>
        </div>
      </Link>

      <nav
        aria-label="Secciones"
        className="order-3 flex basis-full gap-1 rounded-full bg-track p-1 sm:order-2 sm:ml-auto sm:basis-auto"
      >
        {tabs.map((tab) => {
          const active = tab.id === section;
          return (
            <Link
              key={tab.id}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-10 flex-1 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold whitespace-nowrap no-underline transition-colors sm:flex-none sm:px-[18px]",
                active ? "bg-raised text-ink shadow-tab" : "text-ink-2 hover:text-ink",
              )}
            >
              <span className="sm:hidden">{tab.shortLabel}</span>
              <span className="hidden sm:inline">{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-[7px] py-px text-xs font-semibold",
                  active ? "bg-inverse text-on-inverse" : "bg-track-chip text-ink",
                )}
              >
                {tab.count}
              </span>
            </Link>
          );
        })}
      </nav>
      <ThemeToggle className="order-2 sm:order-3" />
    </header>
  );
}

export function PropertyHeaderFallback() {
  return (
    <header className="flex items-center gap-3.5" aria-busy="true">
      <Logo />
      <div className="h-7 w-56 animate-pulse rounded-input bg-track" />
    </header>
  );
}
