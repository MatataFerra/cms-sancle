import { Suspense } from "react";

import { Dock } from "@/components/shell/dock";
import { PropertyHeader, PropertyHeaderFallback } from "@/components/shell/property-header";

export default function PropertyLayout({ children }: LayoutProps<"/propiedades/[slug]">) {
  return (
    <>
      {/* pb-[130px]: room so the floating dock never covers content (spec §5). */}
      <div className="mx-auto flex max-w-[1360px] flex-col gap-[22px] px-4 pt-6 pb-[130px] sm:px-8">
        <Suspense fallback={<PropertyHeaderFallback />}>
          <PropertyHeader />
        </Suspense>
        <main>{children}</main>
      </div>
      <Suspense>
        <Dock />
      </Suspense>
    </>
  );
}
