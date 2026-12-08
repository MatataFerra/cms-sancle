import type { ComponentProps } from "react";

import { cn } from "@/lib/cn";

export function SectionCard({ className, ...props }: ComponentProps<"section">) {
  return (
    <section className={cn("rounded-[22px] border border-line bg-card", className)} {...props} />
  );
}
