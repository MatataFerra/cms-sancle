import { loadPropertyView } from "@/data/server/queries";
import { PropertyShell } from "@/features/property/property-shell";

export default function PropertyLayout({ children, params }: LayoutProps<"/propiedades/[slug]">) {
  // Not awaited: the shell streams in while the data loads (read with `use()` on the client).
  const view = params.then(({ slug }) => loadPropertyView(slug));
  return <PropertyShell view={view}>{children}</PropertyShell>;
}
