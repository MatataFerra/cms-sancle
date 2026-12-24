import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

/**
 * Shows or hides something without moving what's around it: its space is always reserved, so
 * a dialog keeps its size and people learn where things are. Hidden, it's out of reach of the
 * keyboard and screen readers too.
 */
export function Reveal({
  show,
  className,
  children,
}: {
  show: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "transition-[opacity,visibility] duration-200 ease-out motion-reduce:transition-none",
        !show && "invisible opacity-0",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** Lays alternatives over each other, as tall as the tallest. Its children are `Reveal`s. */
export function RevealStack({ children }: { children: ReactNode }) {
  return <div className="grid *:col-start-1 *:row-start-1">{children}</div>;
}
