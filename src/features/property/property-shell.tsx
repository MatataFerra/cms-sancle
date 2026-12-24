"use client";

import { Suspense, type ReactNode } from "react";

import { Dock, DockFallback } from "@/components/shell/dock";
import { PropertyHeader, PropertyHeaderFallback } from "@/components/shell/property-header";
import type { PropertyView } from "@/data/types";

import { PropertyProvider } from "./property-context";

const container = "mx-auto flex max-w-[1360px] flex-col gap-[22px] px-4 pt-6 pb-[130px] sm:px-8";

/**
 * Property chrome (header, dock) plus the context screens read from. It always renders
 * `{children}` — screens suspend on the data with <PropertyReady> — so Next can validate
 * every segment for instant navigation.
 */
export function PropertyShell({
  view,
  children,
}: {
  view: Promise<PropertyView | null>;
  children: ReactNode;
}) {
  return (
    <PropertyProvider view={view}>
      <div className={container}>
        <Suspense fallback={<PropertyHeaderFallback />}>
          <PropertyHeader />
        </Suspense>
        <main className="flex flex-col gap-[22px]">{children}</main>
      </div>
      <Suspense fallback={<DockFallback />}>
        <Dock />
      </Suspense>
    </PropertyProvider>
  );
}
