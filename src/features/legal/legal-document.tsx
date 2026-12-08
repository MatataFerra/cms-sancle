import Link from "next/link";
import type { ReactNode } from "react";

import { CheckIcon, ChevronDownIcon } from "@/components/icons";
import { Logo } from "@/components/shell/logo";
import { SiteFooter } from "@/components/shell/site-footer";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { NauticalChart } from "@/features/landing/nautical-chart";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";
import { LEGAL } from "@/lib/legal";

export type LegalSection = { id: string; title: string; body: ReactNode };

const focus = "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-accent";

const DOCUMENTS = [
  { kind: "terms", label: "Términos y condiciones", short: "Términos", href: routes.terms() },
  { kind: "privacy", label: "Política de privacidad", short: "Privacidad", href: routes.privacy() },
] as const;

const number = (i: number) => String(i + 1).padStart(2, "0");

/**
 * The frame of a legal text: what it is and when it applies, a plain-language summary, an
 * index that follows the reader on wide screens, and the numbered clauses.
 */
export function LegalDocument({
  kind,
  title,
  intro,
  summary,
  sections,
}: {
  kind: (typeof DOCUMENTS)[number]["kind"];
  title: string;
  intro: ReactNode;
  /** The short version, in plain words. It never replaces the clauses. */
  summary: ReactNode[];
  sections: LegalSection[];
}) {
  return (
    <div className="min-h-dvh">
      <section aria-labelledby="titulo" className="relative overflow-hidden border-b border-line">
        <div className="opacity-70">
          <NauticalChart />
        </div>
        <div className="relative mx-auto box-border flex max-w-[1180px] flex-col gap-12 px-4 pt-[22px] pb-14 sm:px-8 sm:pb-16">
          <header className="flex items-center justify-between gap-4">
            <Link
              href={routes.home()}
              className={`flex items-center gap-3 rounded-logo text-ink no-underline ${focus}`}
            >
              <Logo />
              <span className="flex flex-col">
                <span className="font-display text-2xl leading-none font-extrabold tracking-[-0.02em]">
                  Sancle
                </span>
                <span className="mt-[3px] hidden text-xs text-ink-3 sm:block">
                  administratupropiedad.com.ar
                </span>
              </span>
            </Link>
            <ThemeToggle />
          </header>

          <div className="flex flex-col gap-6">
            <nav aria-label="Documentos legales">
              <ul className="m-0 inline-flex list-none flex-wrap gap-1 rounded-full border border-line bg-card/80 p-1 backdrop-blur-sm">
                {DOCUMENTS.map((doc) => {
                  const current = doc.kind === kind;
                  return (
                    <li key={doc.kind}>
                      <Link
                        href={doc.href}
                        aria-current={current ? "page" : undefined}
                        className={cn(
                          "flex min-h-11 items-center rounded-full px-4 text-sm font-semibold no-underline transition-colors",
                          current
                            ? "bg-inverse text-on-inverse hover:text-on-inverse"
                            : "text-ink-2 hover:bg-hover hover:text-ink",
                          focus,
                        )}
                      >
                        <span className="sm:hidden">{doc.short}</span>
                        <span className="hidden sm:inline">{doc.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
            <h1
              id="titulo"
              className="m-0 max-w-[14ch] font-display text-[clamp(44px,7.4vw,96px)] leading-[0.95] font-extrabold tracking-[-0.045em] text-balance"
            >
              {title}
            </h1>
            <div className="max-w-[640px] text-lg leading-relaxed text-ink-2">{intro}</div>
            <p className="m-0 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-3">
              <span>
                Vigente desde el{" "}
                <time dateTime={LEGAL.effectiveIso} className="font-semibold text-ink">
                  {LEGAL.effectiveDate}
                </time>
              </span>
              <span>Versión {LEGAL.version}</span>
            </p>
          </div>
        </div>
      </section>

      <div className="mx-auto box-border max-w-[1180px] px-4 pt-12 pb-16 sm:px-8 sm:pt-16">
        <Summary items={summary} />

        <div className="mt-14 grid gap-10 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-16">
          <Index sections={sections} />
          <main className="flex min-w-0 flex-col">
            {sections.map((section, i) => (
              <section
                key={section.id}
                id={section.id}
                aria-labelledby={`${section.id}-titulo`}
                className="scroll-mt-6 border-t border-line py-10 first:border-t-0 first:pt-0"
              >
                <p className="m-0 mb-2 section-label text-accent-strong">Cláusula {number(i)}</p>
                <h2
                  id={`${section.id}-titulo`}
                  className="m-0 mb-5 font-display text-[clamp(24px,2.6vw,30px)] leading-tight font-extrabold tracking-[-0.025em]"
                >
                  {section.title}
                </h2>
                <div className="flex max-w-[68ch] flex-col gap-4 text-base leading-[1.7] text-ink-2 [&_a]:font-semibold">
                  {section.body}
                </div>
              </section>
            ))}
          </main>
        </div>
      </div>

      <SiteFooter />
    </div>
  );
}

/** The plain-language version, as a ticket: tinted head, tear line, side bites. */
function Summary({ items }: { items: ReactNode[] }) {
  return (
    <aside
      aria-labelledby="resumen-titulo"
      className="relative overflow-hidden rounded-card border border-net-line bg-card"
    >
      <div className="relative bg-net-bg px-6 pt-6 pb-6 sm:px-9 sm:pt-7">
        <p className="m-0 mb-1.5 section-label text-net-fg">Antes de leer</p>
        <h2
          id="resumen-titulo"
          className="m-0 font-display text-[26px] leading-tight font-extrabold tracking-[-0.02em]"
        >
          En pocas palabras
        </h2>
        <span className="absolute inset-x-5 -bottom-px border-t-2 border-dashed border-net-line" />
        <span className="absolute -bottom-[10px] -left-[10px] size-5 rounded-full border border-net-line bg-page" />
        <span className="absolute -right-[10px] -bottom-[10px] size-5 rounded-full border border-net-line bg-page" />
      </div>
      <ul className="m-0 grid list-none gap-x-10 gap-y-4 px-6 pt-7 pb-7 sm:grid-cols-2 sm:px-9">
        {items.map((item, i) => (
          // Static content: the order never changes.
          <li key={i} className="flex gap-3 text-[15px] leading-relaxed text-ink-2">
            <span
              aria-hidden="true"
              className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-positive-bg text-positive-fg"
            >
              <CheckIcon size={14} />
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <p className="m-0 border-t border-line-soft px-6 py-4 text-[13px] text-ink-3 sm:px-9">
        Este resumen ayuda a entender el texto, pero lo que vale son las cláusulas de abajo.
      </p>
    </aside>
  );
}

/** Numbered index. On wide screens it stays beside the text; on phones it folds away. */
function Index({ sections }: { sections: LegalSection[] }) {
  const list = (
    <ol className="m-0 flex list-none flex-col p-0">
      {sections.map((section, i) => (
        <li key={section.id}>
          <a
            href={`#${section.id}`}
            className={cn(
              "flex min-h-11 items-center gap-3 rounded-lg px-2 text-sm text-ink-2 no-underline hover:bg-hover hover:text-ink",
              focus,
            )}
          >
            <span className="w-5 shrink-0 font-display text-xs font-bold text-ink-4 tabular-nums">
              {number(i)}
            </span>
            {section.title}
          </a>
        </li>
      ))}
    </ol>
  );
  return (
    <>
      <details className="group rounded-card-sm border border-line bg-card lg:hidden">
        <summary
          className={cn(
            "flex min-h-12 cursor-pointer list-none items-center justify-between rounded-card-sm px-4 font-semibold [&::-webkit-details-marker]:hidden",
            focus,
          )}
        >
          Índice
          <ChevronDownIcon className="text-ink-3 transition-transform group-open:rotate-180" />
        </summary>
        <div className="border-t border-line-soft p-2">{list}</div>
      </details>
      <nav aria-label="Índice" className="hidden lg:block">
        <div className="sticky top-6">
          <p className="m-0 mb-2 px-2 section-label text-ink-3">Índice</p>
          {list}
          <p className="mt-6 mb-0 px-2 text-[13px] leading-relaxed text-ink-3">
            ¿Dudas? Escribinos a{" "}
            <a href={`mailto:${LEGAL.email}`} className="font-semibold break-all">
              {LEGAL.email}
            </a>
          </p>
        </div>
      </nav>
    </>
  );
}
