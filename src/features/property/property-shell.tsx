"use client";

import { Suspense, type ReactNode } from "react";

import { DevToolbar } from "@/components/shell/dev-toolbar";
import { Dock } from "@/components/shell/dock";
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
          <DevToolbar />
        </Suspense>
        <main className="flex flex-col gap-[22px]">{children}</main>
      </div>
      <Suspense>
        <Dock />
      </Suspense>
    </PropertyProvider>
  );
}

export function ScreenFallback() {
  return (
    <div className="flex flex-col gap-[22px]" aria-busy="true">
      <div className="grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-3.5">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-[120px] animate-pulse rounded-card-sm bg-track" />
        ))}
      </div>
      <div className="h-[520px] animate-pulse rounded-[22px] bg-track" />
    </div>
  );
}
