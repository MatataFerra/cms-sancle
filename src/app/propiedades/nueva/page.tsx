import type { Metadata } from "next";

import { Logo } from "@/components/shell/logo";
import { NewPropertyForm } from "@/features/property/new-property-form";

export const metadata: Metadata = { title: "Nueva propiedad" };

export default function NewPropertyPage() {
  return (
    <main className="mx-auto flex max-w-[520px] flex-col gap-6 px-4 py-8">
      <div className="flex items-center gap-3.5">
        <Logo />
        <h1 className="font-display text-2xl font-extrabold tracking-[-0.02em]">Nueva propiedad</h1>
      </div>
      <section className="rounded-card border border-line bg-card p-6">
        <NewPropertyForm />
      </section>
    </main>
  );
}
