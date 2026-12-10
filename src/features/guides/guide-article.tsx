import Link from "next/link";
import type { ReactNode } from "react";

import { formatDateWithYear } from "@/lib/format";
import { routes } from "@/lib/routes";
import { SITE, siteUrl } from "@/lib/site";

import { GuideCta, guideFocus } from "./guide-shell";
import { type Guide, GUIDES, lastModified } from "./guides";

const bone = "animate-pulse rounded bg-track motion-reduce:animate-none";

/** One guide's head: breadcrumb, title, summary and dates. */
export function GuideHero({ guide }: { guide: Guide }) {
  const modified = lastModified(guide);
  return (
    <div className="flex flex-col gap-5">
      <nav aria-label="Ruta">
        <ol className="m-0 flex list-none flex-wrap items-center gap-2 p-0 text-sm text-ink-3">
          <li>
            <Link href={routes.guides()} className={`font-semibold text-ink-2 ${guideFocus}`}>
              Guías
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-accent-strong">{guide.topic}</li>
        </ol>
      </nav>
      <h1
        id="titulo"
        className="m-0 max-w-[20ch] font-display text-[clamp(36px,5.6vw,72px)] leading-[0.98] font-extrabold tracking-[-0.04em] text-balance"
      >
        {guide.title}
      </h1>
      <p className="m-0 max-w-[640px] text-lg leading-relaxed text-ink-2">{guide.description}</p>
      <p className="m-0 flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-3">
        <span>
          Publicada el{" "}
          <time dateTime={guide.published} className="font-semibold text-ink">
            {formatDateWithYear(guide.published)}
          </time>
        </span>
        {modified !== guide.published && (
          <span>
            Actualizada el{" "}
            <time dateTime={modified} className="font-semibold text-ink">
              {formatDateWithYear(modified)}
            </time>
          </span>
        )}
        <span>{guide.readingMinutes} min de lectura</span>
      </p>
    </div>
  );
}

/** Shaped like the head that's coming, so nothing jumps when it arrives. */
export function GuideHeroFallback() {
  return (
    <div aria-busy="true" aria-label="Cargando" className="flex flex-col gap-5">
      <div className={`h-5 w-32 ${bone}`} />
      <div className="flex max-w-[20ch] flex-col gap-3">
        <div className={`h-[clamp(34px,5vw,64px)] w-full ${bone}`} />
        <div className={`h-[clamp(34px,5vw,64px)] w-3/4 ${bone}`} />
      </div>
      <div className="flex max-w-[640px] flex-col gap-2">
        <div className={`h-5 w-full ${bone}`} />
        <div className={`h-5 w-2/3 ${bone}`} />
      </div>
      <div className={`h-4 w-56 ${bone}`} />
    </div>
  );
}

/** One guide's text, then the pitch and the other guides. */
export function GuideBody({ guide, children }: { guide: Guide; children: ReactNode }) {
  const others = GUIDES.filter((other) => other.slug !== guide.slug).slice(0, 3);
  return (
    <>
      <ArticleJsonLd guide={guide} />
      <article className="mx-auto flex max-w-[68ch] flex-col gap-5 text-[17px] leading-[1.75] text-ink-2">
        {children}
      </article>
      <div className="mx-auto mt-14 max-w-[68ch]">
        <GuideCta />
      </div>
      {others.length > 0 && (
        <section aria-labelledby="mas-guias" className="mx-auto mt-14 max-w-[68ch]">
          <h2
            id="mas-guias"
            className="m-0 mb-4 font-display text-2xl font-extrabold tracking-[-0.02em]"
          >
            Más guías
          </h2>
          <ul className="m-0 flex list-none flex-col gap-1 p-0">
            {others.map((other) => (
              <li key={other.slug}>
                <Link
                  href={routes.guide(other.slug)}
                  className={`flex min-h-11 items-center rounded-lg font-semibold text-ink-2 hover:text-ink ${guideFocus}`}
                >
                  {other.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}

export function GuideBodyFallback() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando"
      className="mx-auto flex max-w-[68ch] flex-col gap-3"
    >
      {Array.from({ length: 9 }, (_, i) => (
        <div key={i} className={`h-4 ${i % 3 === 2 ? "w-3/5" : "w-full"} ${bone}`} />
      ))}
    </div>
  );
}

/** schema.org `Article` + `BreadcrumbList`, so results can show the date and the trail. */
function ArticleJsonLd({ guide }: { guide: Guide }) {
  const url = new URL(routes.guide(guide.slug), siteUrl).href;
  const organization = { "@id": `${siteUrl.href}#organization` };
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        "@id": `${url}#article`,
        headline: guide.title,
        description: guide.description,
        url,
        mainEntityOfPage: url,
        inLanguage: "es-AR",
        datePublished: guide.published,
        dateModified: lastModified(guide),
        image: new URL("/opengraph-image", siteUrl).href,
        author: { "@type": "Organization", name: SITE.name, url: siteUrl.href },
        publisher: organization,
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: SITE.name, item: siteUrl.href },
          {
            "@type": "ListItem",
            position: 2,
            name: "Guías",
            item: new URL(routes.guides(), siteUrl).href,
          },
          { "@type": "ListItem", position: 3, name: guide.title, item: url },
        ],
      },
    ],
  };
  // `<` escaped so no string in the data can close the script tag.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
