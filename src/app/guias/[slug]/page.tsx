import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { GUIDE_CONTENT } from "@/features/guides/content";
import {
  GuideBody,
  GuideBodyFallback,
  GuideHero,
  GuideHeroFallback,
} from "@/features/guides/guide-article";
import { GuideShell } from "@/features/guides/guide-shell";
import { findGuide, GUIDES, lastModified } from "@/features/guides/guides";
import { routes } from "@/lib/routes";

export function generateStaticParams() {
  return GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata(props: PageProps<"/guias/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const guide = findGuide(slug);
  if (!guide) return {};
  const url = routes.guide(guide.slug);
  return {
    title: guide.title,
    description: guide.description,
    robots: { index: true, follow: true },
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      url,
      title: guide.title,
      description: guide.description,
      publishedTime: guide.published,
      modifiedTime: lastModified(guide),
    },
    twitter: { card: "summary_large_image", title: guide.title, description: guide.description },
  };
}

type Params = PageProps<"/guias/[slug]">["params"];

async function guideFrom(params: Params) {
  const { slug } = await params;
  const guide = findGuide(slug);
  if (!guide) notFound();
  return guide;
}

async function Hero({ params }: { params: Params }) {
  return <GuideHero guide={await guideFrom(params)} />;
}

async function Body({ params }: { params: Params }) {
  const guide = await guideFrom(params);
  const load = GUIDE_CONTENT[guide.slug];
  if (!load) notFound();
  const { default: Content } = await load();
  return (
    <GuideBody guide={guide}>
      <Content />
    </GuideBody>
  );
}

/**
 * The frame (logo, sign-in, footer) is the same for every guide, so it's the shell a
 * navigation shows at once; the slug is read inside Suspense. Every guide is prerendered
 * (generateStaticParams), so a first visit and a crawler get the full text in the HTML.
 */
export default function Page({ params }: PageProps<"/guias/[slug]">) {
  return (
    <GuideShell
      hero={
        <Suspense fallback={<GuideHeroFallback />}>
          <Hero params={params} />
        </Suspense>
      }
    >
      <Suspense fallback={<GuideBodyFallback />}>
        <Body params={params} />
      </Suspense>
    </GuideShell>
  );
}
