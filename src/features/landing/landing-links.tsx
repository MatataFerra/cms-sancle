import Link from "next/link";
import type { ReactNode } from "react";

import { ArrowRightIcon } from "@/components/icons";
import { cn } from "@/lib/cn";
import { routes } from "@/lib/routes";

/** Focus ring the brief asks for on every landing action: 3 px accent, 3 px away. */
export const landingFocus =
  "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-accent";

const pill =
  "inline-flex items-center rounded-full font-semibold no-underline transition-colors " +
  landingFocus;

/** The main action: "Iniciar sesión →", in accent-strong so white text stays AA. */
export function SignInCta({ className }: { className?: string }) {
  return (
    <Link
      href={routes.signIn()}
      className={cn(
        pill,
        "h-[58px] gap-2.5 bg-accent-strong px-[30px] text-[17px] text-on-accent shadow-cta hover:text-on-accent hover:brightness-95",
        className,
      )}
    >
      Iniciar sesión
      <ArrowRightIcon />
    </Link>
  );
}

/** Outlined secondary action. `tone="inverse"` is for the dark closing block. */
export function OutlineLink({
  href,
  tone = "page",
  children,
}: {
  href: string;
  tone?: "page" | "inverse";
  children: ReactNode;
}) {
  const className = cn(
    pill,
    "h-[58px] border-[1.5px] px-[26px]",
    tone === "page"
      ? "border-ink bg-card/60 text-[17px] text-ink hover:bg-ink hover:text-page"
      : "border-on-inverse-muted px-6 text-base text-on-inverse hover:bg-inverse-raised hover:text-on-inverse",
  );
  return href.startsWith("#") ? (
    <a href={href} className={className}>
      {children}
    </a>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
