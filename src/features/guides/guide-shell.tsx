import Link from "next/link";
import type { ReactNode } from "react";

import { ArrowRightIcon, LockIcon } from "@/components/icons";
import { Logo } from "@/components/shell/logo";
import { SiteFooter } from "@/components/shell/site-footer";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { NauticalChart } from "@/features/landing/nautical-chart";
import { routes } from "@/lib/routes";

export const guideFocus =
  "focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-accent";

/** The frame of the public guides: logo home, the way in, a chart-paper hero and the footer. */
export function GuideShell({ hero, children }: { hero: ReactNode; children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      <div className="relative overflow-hidden border-b border-line">
        <div className="opacity-70">
          <NauticalChart />
        </div>
        <div className="relative mx-auto box-border flex max-w-[1180px] flex-col gap-10 px-4 pt-[22px] pb-12 sm:px-8 sm:pb-14">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href={routes.home()}
              className={`flex items-center gap-3 rounded-logo text-ink no-underline ${guideFocus}`}
            >
              <Logo />
              <span className="flex flex-col">
                <span className="font-display text-2xl leading-none font-extrabold tracking-[-0.02em]">
                  Sancle
                </span>
                <span className="mt-[3px] hidden text-xs text-ink-3 sm:block">
                  administratupropiedad.com.ar
                </span>
              </span>
            </Link>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <Link
                href={routes.signIn()}
                className={`flex h-11 items-center gap-2 rounded-full bg-inverse px-4 text-sm font-semibold text-on-inverse no-underline hover:bg-inverse-raised hover:text-on-inverse ${guideFocus}`}
              >
                <LockIcon className="text-on-inverse-accent" />
                Iniciar sesión
              </Link>
            </div>
          </header>
          {hero}
        </div>
      </div>
      <main className="mx-auto box-border max-w-[1180px] px-4 pt-12 pb-16 sm:px-8 sm:pt-14">
        {children}
      </main>
      <SiteFooter />
    </div>
  );
}

/** The closing pitch of every guide: what Sancle does with what the guide just explained. */
export function GuideCta() {
  return (
    <aside
      aria-labelledby="guia-cta-titulo"
      className="relative flex flex-col gap-5 overflow-hidden rounded-[24px] bg-inverse px-6 pt-8 pb-9 text-on-inverse sm:px-9"
    >
      <div
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 h-1.5 bg-[repeating-linear-gradient(90deg,var(--color-accent)_0_28px,transparent_28px_56px)]"
      />
      <div>
        <h2
          id="guia-cta-titulo"
          className="m-0 font-display text-[clamp(24px,3vw,34px)] leading-[1.1] font-extrabold tracking-[-0.025em]"
        >
          Todo esto, en un solo calendario
        </h2>
        <p className="mt-2 mb-0 max-w-[52ch] text-base leading-relaxed text-on-inverse-muted">
          Sancle lleva las reservas, señas, gastos, huéspedes y documentos de cada propiedad, para
          vos y para quien te ayuda a administrarla.
        </p>
      </div>
      <Link
        href={routes.signUp()}
        className={`inline-flex h-[52px] items-center gap-2.5 self-start rounded-full bg-accent-strong px-6 text-base font-semibold text-on-accent no-underline hover:text-on-accent hover:brightness-95 ${guideFocus}`}
      >
        Creá tu cuenta
        <ArrowRightIcon />
      </Link>
    </aside>
  );
}
