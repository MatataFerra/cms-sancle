import type { Metadata } from "next";

import { TermsPage } from "@/features/legal/terms";

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description: "Las reglas para usar Sancle y el uso justo que hacemos de los datos que cargás.",
  robots: { index: true, follow: true },
  alternates: { canonical: "/terminos" },
};

export default function Page() {
  return <TermsPage />;
}
