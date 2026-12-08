import type { Metadata } from "next";

import { LandingPage } from "@/features/landing/landing-page";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: SITE.title },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};

/** Fully static; the proxy sends signed-in visitors to /propiedades before it's rendered. */
export default function HomePage() {
  return <LandingPage />;
}
