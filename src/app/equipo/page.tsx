import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getCurrentUser } from "@/auth/current-user";
import { Logo } from "@/components/shell/logo";
import { UserMenu } from "@/components/shell/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { loadTeam } from "@/data/server/team";
import { TeamScreen } from "@/features/team/team-screen";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Equipo" };

async function AccountMenu() {
  return <UserMenu user={await getCurrentUser()} showTeam />;
}

async function Team() {
  return <TeamScreen team={await loadTeam()} />;
}

export default function TeamPage() {
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col px-4 pt-6 pb-16 sm:px-8">
      <header className="flex items-center justify-between gap-4">
        <Link href={routes.properties()} aria-label="Tus propiedades" className="rounded-logo">
          <Logo />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Suspense fallback={<div className="size-11 rounded-full bg-track" />}>
            <AccountMenu />
          </Suspense>
        </div>
      </header>

      <div className="mt-12 mb-10 sm:mt-16 sm:mb-12">
        <h1 className="font-display text-[40px] leading-[1.02] font-extrabold tracking-[-0.035em] sm:text-[56px]">
          Equipo
        </h1>
        <p className="mt-3 max-w-[60ch] text-base text-ink-3">
          Quién entra a cada una de tus propiedades. Una invitación puede cubrir varias.
        </p>
      </div>

      <Suspense
        fallback={<div className="h-64 animate-pulse rounded-[22px] bg-track" aria-busy="true" />}
      >
        <Team />
      </Suspense>
    </main>
  );
}
