import type { PlainDate } from "@/lib/dates";
import { formatCreatedOn } from "@/lib/format";

/** Who created a record and when. Records from before 2026-12-16 have no author. */
export type RecordOrigin = {
  authorId: string | null;
  authorName: string | null;
  /** ISO timestamp. */
  createdAt: string;
};

/** "cargada" for bookings, "cargado" for expenses, "short" for payments and documents. */
export type OriginStyle = "cargada" | "cargado" | "short";

/** "Cargada por Ana · 3 dic", "Cargado por vos · 3 dic", "Ana · 3 dic" or, without author, "Cargada el 3 dic". */
export function originLabel(
  origin: RecordOrigin,
  viewer: { id: string; today: PlainDate },
  style: OriginStyle,
): string {
  const when = formatCreatedOn(origin.createdAt, viewer.today);
  const isViewer = origin.authorId !== null && origin.authorId === viewer.id;
  const author = isViewer ? "vos" : origin.authorName;
  const verb = style === "cargada" ? "Cargada" : "Cargado";
  if (author === null) return style === "short" ? when : `${verb} el ${when}`;
  if (style === "short") return `${isViewer ? "Vos" : author} · ${when}`;
  return `${verb} por ${author} · ${when}`;
}
