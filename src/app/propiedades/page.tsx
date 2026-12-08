import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";

import { getCurrentUser } from "@/auth/current-user";
import { managesAnyProperty } from "@/data/server/queries";
import { PlusIcon } from "@/components/icons";
import { Logo } from "@/components/shell/logo";
import { UserMenu } from "@/components/shell/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { buttonClass } from "@/components/ui/button";
import { PropertiesList, PropertiesListFallback } from "@/features/property/properties-list";
import { todayInArgentina } from "@/lib/dates";
import { formatLongDate } from "@/lib/format";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Propiedades" };

async function AccountMenu() {
  return <UserMenu user={await getCurrentUser()} showTeam={await managesAnyProperty()} />;
}

/** "Martes 8 de diciembre": today in Argentina, computed per request. */
async function TodayLine() {
  await connection();
  return (
    <p className="mt-3 text-base text-ink-3 first-letter:uppercase">
      {formatLongDate(todayInArgentina())}
    </p>
  );
}

export default function PropertiesPage() {
  return (
    <main className="mx-auto flex max-w-[1360px] flex-col px-4 pt-6 pb-16 sm:px-8">
      <header className="flex items-center justify-between gap-4">
        <Logo />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Suspense fallback={<div className="size-11 rounded-full bg-track" />}>
            <AccountMenu />
          </Suspense>
        </div>
      </header>

      <div className="mt-12 mb-10 flex flex-wrap items-end justify-between gap-x-8 gap-y-5 sm:mt-16 sm:mb-12">
        <div>
          <h1 className="font-display text-[40px] leading-[1.02] font-extrabold tracking-[-0.035em] sm:text-[56px]">
            Tus propiedades
          </h1>
          <Suspense fallback={<p className="mt-3 h-6" />}>
            <TodayLine />
          </Suspense>
        </div>
        <Link
          href={routes.newProperty()}
          className={buttonClass({ variant: "accent", size: "lg" })}
        >
          <PlusIcon size={18} />
          Nueva propiedad
        </Link>
      </div>

      <Suspense fallback={<PropertiesListFallback />}>
        <PropertiesList />
      </Suspense>
    </main>
  );
}
