"use client";

import { notFound, useParams } from "next/navigation";
import { useMemo, type ReactNode } from "react";

import { DevToolbar } from "@/components/shell/dev-toolbar";
import { Dock } from "@/components/shell/dock";
import { PropertyHeader, PropertyHeaderFallback } from "@/components/shell/property-header";
import { useLocalDataReady, usePropertyBySlug, usePropertyData, useRole } from "@/data/hooks";
import { todayInArgentina } from "@/lib/dates";

import { PropertyProvider, type PropertyContextValue } from "./property-context";

const container = "mx-auto flex max-w-[1360px] flex-col gap-[22px] px-4 pt-6 pb-[130px] sm:px-8";

/**
 * Property chrome (header, dock) plus the context screens read from. It always renders
 * `{children}` — screens wait for the data with <PropertyReady> — so Next can validate
 * every segment for instant navigation.
 */
export function PropertyShell({ children }: { children: ReactNode }) {
  const ready = useLocalDataReady();
  const { slug } = useParams<{ slug: string }>();
  const property = usePropertyBySlug(slug);
  const role = useRole(property?.id ?? "");
  const data = usePropertyData(property?.id ?? "");
  // Client-only: computed after hydration so prerendering never reads the clock.
  const today = useMemo(() => (ready ? todayInArgentina() : null), [ready]);

  if (ready && (!property || !role)) notFound();
  const value: PropertyContextValue | null =
    ready && property && role && today ? { property, role, data, today } : null;

  return (
    <PropertyProvider value={value}>
      <div className={container}>
        {value ? <PropertyHeader /> : <PropertyHeaderFallback />}
        {value && <DevToolbar />}
        <main className="flex flex-col gap-[22px]">{children}</main>
      </div>
      {value && <Dock />}
    </PropertyProvider>
  );
}

export function PropertyShellFallback() {
  return (
    <div className={container} aria-busy="true">
      <PropertyHeaderFallback />
      <ScreenFallback />
    </div>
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
