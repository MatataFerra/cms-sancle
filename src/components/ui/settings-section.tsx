import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import { SectionCard } from "./section-card";

/** A card with the topic on the left and its controls on the right (stacked on phones). */
export function SettingsSection({
  id,
  title,
  description,
  tone = "default",
  children,
}: {
  id: string;
  title: string;
  description: ReactNode;
  tone?: "default" | "danger";
  children: ReactNode;
}) {
  return (
    <SectionCard
      id={id}
      aria-labelledby={`${id}-titulo`}
      className={cn(
        "grid scroll-mt-6 gap-5 p-[22px] sm:p-7 md:grid-cols-[minmax(0,240px)_minmax(0,1fr)] md:gap-10",
        tone === "danger" && "border-danger/35",
      )}
    >
      <div>
        <h2
          id={`${id}-titulo`}
          className={cn(
            "font-display text-[20px] leading-tight font-extrabold",
            tone === "danger" && "text-danger-fg",
          )}
        >
          {title}
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-3">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </SectionCard>
  );
}
