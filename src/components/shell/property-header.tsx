"use client";

import Link from "next/link";

import { SettingsIcon } from "@/components/icons";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { upcomingStays } from "@/domain/booking";
import { useCan, useProperty } from "@/features/property/property-context";
import { PropertyPhoto } from "@/features/property/property-photo";
import { cn } from "@/lib/cn";
import { can } from "@/domain/permissions";
import { routes } from "@/lib/routes";

import { Logo } from "./logo";
import { PropertySwitcher } from "./property-switcher";
import { UserMenu } from "./user-menu";
import { useSection, type Section } from "./use-section";

export function PropertyHeader() {
  const { property, properties, data, today, user } = useProperty();
  const canManageMembers = useCan("member:manage");
  const canEditProperty = useCan("property:update");
  const { section, month } = useSection();
  const activeTab: Section = section === "reservas" ? "calendario" : section;

  const tabs = [
    {
      id: "calendario",
      label: "Calendario",
      shortLabel: "Calendario",
      href: routes.calendar(property.slug, { month }),
      count: upcomingStays(data.bookings, today).length,
    },
    {
      id: "gastos",
      label: "Gastos y roturas",
      shortLabel: "Gastos",
      href: routes.expenses(property.slug, { month }),
      count: data.expenses.filter((e) => e.pending).length,
    },
    {
      id: "contactos",
      label: "Contactos",
      shortLabel: "Contactos",
      href: routes.contacts(property.slug),
      count: data.contacts.length,
    },
  ] satisfies { id: Section; label: string; shortLabel: string; href: string; count: number }[];

  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="order-1 flex min-w-0 flex-1 items-center gap-3.5 sm:flex-none">
        <Link
          href={routes.properties()}
          aria-label="Tus propiedades"
          className="shrink-0 rounded-logo"
        >
          {/* The photo, when there is one, tells properties apart at a glance. */}
          {property.photoId ? (
            <PropertyPhoto property={property} className="size-12 rounded-logo" />
          ) : (
            <Logo />
          )}
        </Link>
        <div className="min-w-0">
          <PropertySwitcher current={property} properties={properties} />
          {property.description && (
            <div className="mt-0.5 truncate text-[13px] text-ink-3">{property.description}</div>
          )}
        </div>
      </div>

      <nav
        aria-label="Secciones"
        className="order-3 flex basis-full gap-1 rounded-full bg-track p-1 sm:order-2 sm:ml-auto sm:basis-auto"
      >
        {tabs.map((tab) => {
          const active = tab.id === activeTab;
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
      <div className="order-2 flex items-center gap-2 sm:order-3">
        <ThemeToggle />
        {canEditProperty && (
          <Link
            href={routes.propertySettings(property.slug)}
            aria-label="Ajustes de la propiedad"
            title="Ajustes de la propiedad"
            aria-current={section === "ajustes" ? "page" : undefined}
            className={cn(
              // Phones keep it in the account menu: the header row has no room left there.
              "hidden size-11 shrink-0 items-center justify-center rounded-full text-ink no-underline transition-colors sm:flex",
              section === "ajustes" ? "bg-inverse text-on-inverse" : "bg-track hover:bg-hover",
            )}
          >
            <SettingsIcon size={18} />
          </Link>
        )}
        <UserMenu
          user={user}
          membersHref={canManageMembers ? routes.members(property.slug) : undefined}
          settingsHref={canEditProperty ? routes.propertySettings(property.slug) : undefined}
          showTeam={properties.some((p) => can(p.role, "member:manage"))}
        />
      </div>
    </header>
  );
}

/** Same rows as the header (two on phones: name, then tabs) so the page doesn't jump. */
export function PropertyHeaderFallback() {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4" aria-busy="true">
      <div className="order-1 flex min-h-[66px] min-w-0 flex-1 items-center gap-3.5 sm:flex-none">
        <Logo />
        <div className="flex min-w-0 flex-col gap-2">
          <div className="h-7 w-56 max-w-full animate-pulse rounded-input bg-track" />
          <div className="h-4 w-40 max-w-full animate-pulse rounded-input bg-track" />
        </div>
      </div>
      <div className="order-3 h-12 basis-full animate-pulse rounded-full bg-track sm:order-2 sm:ml-auto sm:w-[467px] sm:basis-auto" />
      <div className="order-2 flex items-center gap-2 sm:order-3">
        <div className="h-11 w-11 rounded-full bg-track sm:h-12 sm:w-[132px]" />
        <div className="size-11 rounded-full bg-track" />
      </div>
    </header>
  );
}
