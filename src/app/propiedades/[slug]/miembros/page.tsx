import type { Metadata } from "next";

import { loadMembers } from "@/data/server/queries";
import { MembersScreen } from "@/features/members/members-screen";
import { PropertyReady } from "@/features/property/property-context";
import { ScreenFallback } from "@/features/property/property-shell";

export const metadata: Metadata = { title: "Miembros" };

export default function MembersPage({ params }: PageProps<"/propiedades/[slug]/miembros">) {
  const view = params.then(({ slug }) => loadMembers(slug));
  return (
    <PropertyReady fallback={<ScreenFallback />}>
      <MembersScreen view={view} />
    </PropertyReady>
  );
}
