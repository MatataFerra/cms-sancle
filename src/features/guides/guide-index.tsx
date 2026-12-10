import Link from "next/link";

import { ArrowRightIcon } from "@/components/icons";
import { formatDateWithYear } from "@/lib/format";
import { routes } from "@/lib/routes";

import { GuideCta, guideFocus, GuideShell } from "./guide-shell";
import { GUIDES } from "./guides";

/** /guias: every guide, newest first. */
export function GuideIndex() {
  return (
    <GuideShell
      hero={
        <div className="flex flex-col gap-5">
          <p className="m-0 section-label text-accent-strong">Guías</p>
          <h1
            id="titulo"
            className="m-0 max-w-[16ch] font-display text-[clamp(40px,6.4vw,84px)] leading-[0.95] font-extrabold tracking-[-0.045em] text-balance"
          >
            Administrar un alquiler temporario, paso a paso
          </h1>
          <p className="m-0 max-w-[620px] text-lg leading-relaxed text-ink-2">
            Guías prácticas para propietarios: reservas, señas, huéspedes, gastos y cómo saber
            cuánto te queda de verdad cada mes.
          </p>
        </div>
      }
    >
      <ul className="m-0 grid list-none gap-4 p-0 md:grid-cols-2">
        {GUIDES.map((guide) => (
          <li key={guide.slug}>
            <Link
              href={routes.guide(guide.slug)}
              className={`group flex h-full flex-col gap-3 rounded-card border border-line bg-card p-6 text-ink no-underline transition-colors hover:border-accent sm:p-7 ${guideFocus}`}
            >
              <span className="section-label text-accent-strong">{guide.topic}</span>
              <span className="font-display text-[26px] leading-tight font-extrabold tracking-[-0.02em] text-balance">
                {guide.title}
              </span>
              <span className="text-[15px] leading-relaxed text-ink-2">{guide.description}</span>
              <span className="mt-auto flex items-center justify-between gap-3 pt-2 text-sm text-ink-3">
                <span>
                  <time dateTime={guide.published}>{formatDateWithYear(guide.published)}</time> ·{" "}
                  {guide.readingMinutes} min de lectura
                </span>
                <ArrowRightIcon className="text-accent-strong transition-transform group-hover:translate-x-1" />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <div className="mt-14">
        <GuideCta />
      </div>
    </GuideShell>
  );
}
