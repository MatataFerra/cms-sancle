import Link from "next/link";

import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import { LEGAL } from "@/lib/legal";

const link =
  "flex min-h-11 items-center rounded-md font-medium text-ink-3 no-underline hover:text-ink hover:underline focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-accent";

/** Links to the legal pages, for any public screen. */
export function LegalLinks({ className }: { className?: string }) {
  return (
    <nav aria-label="Legal" className={className}>
      <ul className="m-0 flex list-none flex-wrap items-center gap-x-5 p-0">
        <li>
          <Link href={routes.terms()} className={link}>
            Términos y condiciones
          </Link>
        </li>
        <li>
          <Link href={routes.privacy()} className={link}>
            Política de privacidad
          </Link>
        </li>
      </ul>
    </nav>
  );
}

/** The foot of the public pages: who makes it, and the legal links. */
export function SiteFooter({ className }: { className?: string }) {
  return (
    <footer className={cn("mx-auto box-border w-full max-w-[1360px] px-4 pb-8 sm:px-8", className)}>
      <div className="flex flex-col gap-x-8 gap-y-2 border-t border-line pt-5 text-[13px] text-ink-4 md:flex-row md:items-center md:justify-between">
        <p className="m-0 leading-relaxed">
          Sancle · administratupropiedad.com.ar · Hecho en San Clemente del Tuyú, Buenos Aires
        </p>
        <div className="flex flex-wrap items-center gap-x-5">
          <Link href={routes.guides()} className={link}>
            Guías
          </Link>
          <LegalLinks />
          <a href={`mailto:${LEGAL.email}`} className={link}>
            {LEGAL.email}
          </a>
        </div>
      </div>
    </footer>
  );
}
