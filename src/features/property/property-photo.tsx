import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";

/**
 * The property's photo, or nothing when it has none. Served by the app (members only) under
 * an immutable URL, so it loads once per photo.
 */
export function PropertyPhoto({
  property,
  className,
}: {
  property: { id: string; photoId: string | null };
  /** Decorative: the name is always written next to it. */
  className?: string;
}) {
  if (!property.photoId) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a private, already-shrunk photo
    <img
      src={routes.propertyPhoto(property.id, property.photoId)}
      alt=""
      decoding="async"
      className={cn("object-cover", className)}
    />
  );
}
