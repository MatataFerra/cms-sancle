import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { getFreshSession } from "@/auth/current-user";
import { LandingPage } from "@/features/landing/landing-page";
import { routes } from "@/lib/routes";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: SITE.title },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};

/**
 * Signed-in visitors go straight to their properties. This reads the request (cookies), so
 * it sits in its own Suspense boundary: the landing itself stays in the prerendered shell.
 */
async function RedirectIfSignedIn() {
  if (await getFreshSession()) redirect(routes.properties());
  return null;
}

export default function HomePage() {
  return (
    <>
      <Suspense fallback={null}>
        <RedirectIfSignedIn />
      </Suspense>
      <LandingPage />
    </>
  );
}
