import type { Metadata } from "next";

import { Logo } from "@/components/shell/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { Suspense } from "react";

import { PropertiesList, PropertiesListFallback } from "@/features/property/properties-list";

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
      <Suspense fallback={<PropertiesListFallback />}>
        <PropertiesList />
      </Suspense>
    </main>
  );
}
