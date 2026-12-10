import Link from "next/link";

import { LockIcon, SwapIcon } from "@/components/icons";
import { Logo } from "@/components/shell/logo";
import { SiteFooter } from "@/components/shell/site-footer";
import { routes } from "@/lib/routes";

import { ClosingCta } from "./closing-cta";
import { FeatureStory, type StoryStep } from "./feature-story";
import { landingFocus, OutlineLink, SignInCta } from "./landing-links";
import { NauticalChart } from "./nautical-chart";
import { STORY_PANELS } from "./story-panels";
import { WeekPreview } from "./week-preview";

const STEPS: StoryStep[] = [
  {
    num: "01",
    label: "Calendario",
    title: "Calendario por medio día",
    text: "Cada estadía empieza a la tarde y termina a la mañana. Los recambios del mismo día se ven de un vistazo y nunca se pisan dos reservas.",
  },
  {
    num: "02",
    label: "Documentos",
    title: "Documentos en cada reserva",
    text: "DNI, contrato y comprobante de seña guardados en privado, con lo que falta marcado antes de que llegue el huésped.",
  },
  {
    num: "03",
    label: "Neto del mes",
    title: "El neto real de cada mes",
    text: "Precio por noche o total acordado, roturas, limpiezas y servicios. Lo que le cobrás al huésped no te resta.",
  },
  {
    num: "04",
    label: "Propiedades y equipo",
    title: "Tus propiedades y tu equipo",
    text: "Varias propiedades, cada una con su calendario. Invitá a quien te ayuda a administrar, y los huéspedes se agendan solos.",
  },
];

/** Entrance: each half of the title, then the copy, rises into place once. */
const rise = "inline-block motion-safe:animate-rise";

/** The public front page: what the app does, and the way in. Static: it reads no data. */
export function LandingPage() {
  return (
    <div className="min-h-dvh">
      <section aria-labelledby="titulo" className="relative overflow-hidden border-b border-line">
        <NauticalChart />
        <div className="relative mx-auto box-border flex max-w-[1360px] flex-col gap-10 px-4 pt-[22px] pb-[72px] sm:px-8">
          <header className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href={routes.home()}
              className={`flex items-center gap-3 rounded-logo no-underline ${landingFocus}`}
            >
              <Logo />
              <span className="flex flex-col">
                <span className="font-display text-[38px] leading-none font-extrabold tracking-[-0.03em] text-ink">
                  Sancle
                </span>
                <span className="mt-1 text-xs text-ink-3">administratupropiedad.com.ar</span>
              </span>
            </Link>
            <nav aria-label="Principal" className="flex items-center gap-2">
              <a
                href="#funciones"
                className={`flex h-11 items-center rounded-full px-3.5 text-[15px] font-medium text-ink no-underline hover:bg-hover ${landingFocus}`}
              >
                Qué hace
              </a>
              <Link
                href={routes.guides()}
                className={`flex h-11 items-center rounded-full px-3.5 text-[15px] font-medium text-ink no-underline hover:bg-hover ${landingFocus}`}
              >
                Guías
              </Link>
              <Link
                href={routes.signIn()}
                className={`flex h-12 items-center gap-2.5 rounded-full bg-inverse px-[22px] text-[15px] font-semibold text-on-inverse no-underline hover:bg-inverse-raised hover:text-on-inverse ${landingFocus}`}
              >
                <LockIcon className="text-on-inverse-accent" />
                Iniciar sesión
              </Link>
            </nav>
          </header>

          <div className="flex flex-wrap justify-between gap-3 text-xs font-semibold tracking-[0.14em] text-ink-2 uppercase">
            <span>
              Software para alquileres temporarios · Reservas · Cobros · Gastos · Huéspedes
            </span>
            <span>36°21′ S · 56°43′ O · Hecho en San Clemente del Tuyú</span>
          </div>

          <h1
            id="titulo"
            className="m-0 max-w-[13ch] font-display text-[clamp(60px,11.2vw,172px)] leading-[0.9] font-extrabold tracking-[-0.05em]"
          >
            <span className={rise}>Cada estadía,</span>{" "}
            <span className={`${rise} motion-safe:[animation-delay:120ms]`}>
              en su lugar<span className="sr-only">.</span>
              {/* The full stop is the turnover knot: where one stay ends and the next begins. */}
              <span
                aria-hidden="true"
                className="ml-[0.06em] inline-flex size-[0.42em] items-center justify-center rounded-full bg-card align-baseline shadow-[0_0_0_0.05em_var(--color-accent),0_0.06em_0.14em_rgb(16_40_46/0.18)]"
              >
                <SwapIcon
                  strokeWidth={2.8}
                  className="size-[56%] text-accent-strong motion-safe:animate-knot"
                />
              </span>
            </span>
          </h1>

          <div className="flex flex-wrap items-end justify-between gap-10">
            <div className="flex max-w-[560px] flex-[1_1_420px] flex-col gap-[26px] motion-safe:animate-rise motion-safe:[animation-delay:300ms]">
              <p className="m-0 text-[21px] leading-normal text-ink-2">
                Reservas, cobros, gastos y roturas, huéspedes y documentos de cada propiedad, en un
                calendario. Para vos y para quien te ayuda a administrarla, con el{" "}
                <strong className="text-ink">neto real de cada mes</strong> a la vista.
              </p>
              <div className="flex flex-wrap gap-3">
                <SignInCta />
                <OutlineLink href="#funciones">Ver qué hace</OutlineLink>
              </div>
              <p className="m-0 text-sm text-ink-3">
                ¿Todavía no tenés cuenta?{" "}
                <Link href={routes.signUp()} className={`font-semibold ${landingFocus}`}>
                  Creá tu cuenta
                </Link>
              </p>
            </div>
            <WeekPreview />
          </div>
        </div>
      </section>

      <section
        id="funciones"
        aria-labelledby="funciones-titulo"
        className="mx-auto box-border max-w-[1360px] scroll-mt-4 px-4 pt-24 pb-10 sm:px-8"
      >
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2
            id="funciones-titulo"
            className="m-0 max-w-[14ch] font-display text-[clamp(36px,5vw,64px)] leading-none font-extrabold tracking-[-0.035em]"
          >
            Lo que antes estaba en cuatro lugares
          </h2>
          <p className="m-0 max-w-[420px] text-[17px] leading-[1.55] text-ink-2">
            Planillas, el chat del celular, carpetas con fotos de DNI y la libreta de gastos. Bajá y
            miralo en un solo panel.
          </p>
        </div>
        <FeatureStory steps={STEPS} panels={STORY_PANELS} />
      </section>

      <ClosingCta />
      <SiteFooter />
    </div>
  );
}
