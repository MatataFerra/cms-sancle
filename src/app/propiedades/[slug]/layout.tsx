import { Suspense } from "react";

import { PropertyShell, PropertyShellFallback } from "@/features/property/property-shell";

export default function PropertyLayout({ children }: LayoutProps<"/propiedades/[slug]">) {
  return (
    <Suspense fallback={<PropertyShellFallback />}>
      <PropertyShell>{children}</PropertyShell>
    </Suspense>
  );
}
