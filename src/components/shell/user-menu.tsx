"use client";

import { Menu } from "@base-ui/react/menu";
import Link from "next/link";

import { authClient } from "@/auth/auth-client";
import type { CurrentUser } from "@/auth/current-user";
import { initials } from "@/lib/format";
import { hardNavigate } from "@/lib/navigate";
import { routes } from "@/lib/routes";

const item =
  "flex min-h-11 w-full cursor-pointer items-center rounded-lg px-3 text-left text-sm font-medium text-ink no-underline outline-none data-[highlighted]:bg-hover";

/**
 * Avatar button with the account menu: properties, team (only for owners: an admin has no
 * one to manage), members, the property's settings and sign out.
 */
export function UserMenu({
  user,
  membersHref,
  settingsHref,
  showTeam,
}: {
  user: CurrentUser;
  membersHref?: string;
  /** Owners only: the current property's settings. */
  settingsHref?: string;
  showTeam: boolean;
}) {
  return (
    <Menu.Root>
      <Menu.Trigger className="flex size-11 shrink-0 items-center justify-center rounded-full bg-track text-sm font-bold text-ink hover:bg-hover">
        <span aria-hidden="true">{initials(user.name)}</span>
        <span className="sr-only">Cuenta de {user.name}</span>
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={6} align="end" className="z-50 outline-none">
          <Menu.Popup className="min-w-60 rounded-xl border border-line bg-card p-1.5 shadow-dock outline-none">
            <div className="px-3 pt-2 pb-2.5">
              <div className="truncate text-sm font-semibold">{user.name}</div>
              <div className="truncate text-xs text-ink-3">{user.email}</div>
            </div>
            <Menu.Separator className="mx-1 my-1 h-px bg-line" />
            <Menu.LinkItem
              closeOnClick
              render={<Link href={routes.properties()} />}
              className={item}
            >
              Mis propiedades
            </Menu.LinkItem>
            {showTeam && (
              <Menu.LinkItem closeOnClick render={<Link href={routes.team()} />} className={item}>
                Equipo
              </Menu.LinkItem>
            )}
            {membersHref && (
              <Menu.LinkItem closeOnClick render={<Link href={membersHref} />} className={item}>
                Miembros e invitaciones
              </Menu.LinkItem>
            )}
            {settingsHref && (
              <Menu.LinkItem closeOnClick render={<Link href={settingsHref} />} className={item}>
                Ajustes de la propiedad
              </Menu.LinkItem>
            )}
            <Menu.Separator className="mx-1 my-1 h-px bg-line" />
            <Menu.LinkItem closeOnClick render={<Link href={routes.account()} />} className={item}>
              Tu cuenta
            </Menu.LinkItem>
            <Menu.Item
              className={item}
              onClick={() => {
                void authClient.signOut().then(() => {
                  hardNavigate(routes.signIn());
                });
              }}
            >
              Cerrar sesión
            </Menu.Item>
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  );
}
