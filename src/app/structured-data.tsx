import { SITE, siteUrl } from "@/lib/site";

/**
 * schema.org JSON-LD for the landing: `WebSite` gives Google the site name to show in results
 * (instead of the bare domain) and `Organization` ties the logo to it.
 */
export function StructuredData() {
  const url = siteUrl.href;
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${url}#website`,
        url,
        name: SITE.name,
        alternateName: siteUrl.host,
        description: SITE.description,
        inLanguage: "es-AR",
        publisher: { "@id": `${url}#organization` },
      },
      {
        "@type": "Organization",
        "@id": `${url}#organization`,
        name: SITE.name,
        url,
        logo: new URL("/icon-512.png", siteUrl).href,
      },
    ],
  };
  // `<` escaped so no string in the data can close the script tag.
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
