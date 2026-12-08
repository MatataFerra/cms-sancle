import type { Metadata } from "next";

import { PrivacyPage } from "@/features/legal/privacy";

export const metadata: Metadata = {
  title: "Política de privacidad",
  description:
    "Qué datos guarda Sancle, para qué, dónde y por cuánto tiempo, y cómo ejercer tus derechos.",
  robots: { index: true, follow: true },
  alternates: { canonical: "/privacidad" },
};

export default function Page() {
  return <PrivacyPage />;
}
