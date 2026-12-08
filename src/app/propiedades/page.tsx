import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getCurrentUser } from "@/auth/current-user";
import { Logo } from "@/components/shell/logo";
import { UserMenu } from "@/components/shell/user-menu";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { buttonClass } from "@/components/ui/button";
import { PropertiesList, PropertiesListFallback } from "@/features/property/properties-list";
import { routes } from "@/lib/routes";

export const metadata: Metadata = { title: "Propiedades" };

async function AccountMenu() {
  return <UserMenu user={await getCurrentUser()} />;
}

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
        <div className="flex items-center gap-2">
          <Link href={routes.newProperty()} className={buttonClass({ variant: "accent" })}>
            Nueva propiedad
          </Link>
          <ThemeToggle />
          <Suspense fallback={<div className="size-11 rounded-full bg-track" />}>
            <AccountMenu />
          </Suspense>
        </div>
      </header>
      <Suspense fallback={<PropertiesListFallback />}>
        <PropertiesList />
      </Suspense>
    </main>
  );
}
