import { routes } from "@/lib/routes";

import { OutlineLink, SignInCta } from "./landing-links";

export function ClosingCta() {
  return (
    <section
      aria-labelledby="cierre-titulo"
      className="mx-auto mb-12 box-border max-w-[1360px] px-4 sm:px-8"
    >
      <div className="relative flex flex-wrap items-center justify-between gap-6 overflow-hidden rounded-[28px] bg-inverse px-7 pt-9 pb-10 text-on-inverse sm:px-11 sm:py-10">
        {/* The lifeguard stripe, along the bottom edge this time. */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-1.5 bg-[repeating-linear-gradient(90deg,var(--color-accent)_0_28px,transparent_28px_56px)]"
        />
        <div>
          <h2
            id="cierre-titulo"
            className="m-0 font-display text-[clamp(28px,3.4vw,44px)] leading-[1.05] font-extrabold tracking-[-0.03em]"
          >
            La temporada ya empezó.
          </h2>
          <p className="mt-2 mb-0 text-base text-on-inverse-muted">
            Entrá para ver quién llega esta semana, o pedí acceso para tu propiedad.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <OutlineLink href={routes.signUp()} tone="inverse">
            Pedir acceso
          </OutlineLink>
          <SignInCta className="shadow-none" />
        </div>
      </div>
      <p className="mx-1 mt-5 mb-0 text-[13px] text-ink-4">
        Sancle · administratupropiedad.com.ar · Hecho en San Clemente del Tuyú, Buenos Aires
      </p>
    </section>
  );
}
