import type { Metadata } from "next";

import { NotFoundPage } from "@/features/not-found/not-found-page";

export const metadata: Metadata = { title: "Página no encontrada" };

export default function NotFound() {
  return <NotFoundPage />;
}
