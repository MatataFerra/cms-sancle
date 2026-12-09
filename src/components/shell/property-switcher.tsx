"use client";

import { Menu } from "@base-ui/react/menu";
import Link from "next/link";

import { ChevronDownIcon, PlusIcon } from "@/components/icons";
import type { PropertyLink } from "@/data/types";
import { can } from "@/domain/permissions";
import { routes } from "@/lib/routes";

import { useSection, type Section } from "./use-section";

const item =
  "flex min-h-11 w-full cursor-pointer items-center gap-2 rounded-lg px-3 text-left text-sm font-medium text-ink no-underline outline-none data-[highlighted]:bg-hover";

/** Same section and month in another property (members only if you may manage them there). */
function hrefFor(
  target: PropertyLink,
  section: Section,
  month: ReturnType<typeof useSection>["month"],
) {
  switch (section) {
    case "gastos":
      return routes.expenses(target.slug, { month });
    case "contactos":
      return routes.contacts(target.slug);
    case "ajustes":
      return can(target.role, "property:update")
        ? routes.propertySettings(target.slug)
        : routes.calendar(target.slug, { month });
    case "miembros":
      return can(target.role, "member:manage")
        ? routes.members(target.slug)
        : routes.calendar(target.slug, { month });
    default:
      return routes.calendar(target.slug, { month });
  }
}

/** The property name; with more than one property it opens a menu to switch. */
export function PropertySwitcher({
  current,
  properties,
}: {
  current: { slug: string; name: string };
  properties: PropertyLink[];
}) {
  const { section, month } = useSection();
  const title = (
    <span className="truncate font-display text-2xl leading-tight font-extrabold tracking-[-0.02em]">
      {current.name}
    </span>
  );

  return (
    <Menu.Root>
      <Menu.Trigger
        aria-label={`Propiedad: ${current.name}. Cambiar de propiedad`}
        className="-mx-2 flex min-h-11 min-w-0 items-center gap-1.5 rounded-input px-2 text-ink hover:bg-hover"
      >
        {title}
        <ChevronDownIcon size={18} className="shrink-0 text-ink-3" />
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={6} align="start" className="z-50 outline-none">
          <Menu.Popup className="max-h-[70dvh] min-w-64 overflow-y-auto rounded-xl border border-line bg-card p-1.5 shadow-dock outline-none">
            <div className="px-3 pt-1.5 pb-1 section-label text-ink-4">Tus propiedades</div>
            {properties.map((p) => (
              <Menu.LinkItem
                key={p.slug}
                closeOnClick
                render={<Link href={hrefFor(p, section, month)} />}
                aria-current={p.slug === current.slug ? "page" : undefined}
                className={`${item} aria-[current=page]:font-bold`}
              >
                <span className="flex-1 truncate">{p.name}</span>
                {p.slug === current.slug && <span className="text-xs text-ink-4">Actual</span>}
              </Menu.LinkItem>
            ))}
            <Menu.Separator className="mx-1 my-1 h-px bg-line" />
            <Menu.LinkItem
              closeOnClick
              render={<Link href={routes.newProperty()} />}
              className={item}
            >
              <PlusIcon size={16} /> Nueva propiedad
            </Menu.LinkItem>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
