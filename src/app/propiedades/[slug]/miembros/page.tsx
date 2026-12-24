import type { Metadata } from "next";

import { loadMembers } from "@/data/server/queries";
import { MembersScreen } from "@/features/members/members-screen";
import { PropertyReady } from "@/features/property/property-context";
import { MembersFallback } from "@/features/property/screen-fallbacks";

export const metadata: Metadata = { title: "Miembros" };

export default function MembersPage({ params }: PageProps<"/propiedades/[slug]/miembros">) {
  const view = params.then(({ slug }) => loadMembers(slug));
  return (
    <PropertyReady fallback={<MembersFallback />}>
      <MembersScreen view={view} />
    </PropertyReady>
  );
}
