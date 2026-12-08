import Link from "next/link";

import { routes } from "@/lib/routes";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-start gap-3 px-4 py-24 sm:px-8">
      <p className="section-label text-ink-3">Error 404</p>
      <h1 className="font-display text-3xl font-extrabold tracking-[-0.02em]">
        No encontramos esa página
      </h1>
      <Link href={routes.properties()} className="font-semibold">
        Volver a tus propiedades
      </Link>
    </main>
  );
}
