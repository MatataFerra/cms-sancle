import Link from "next/link";

import { ArrowRightIcon } from "@/components/icons";
import { Logo } from "@/components/shell/logo";
import { SiteFooter } from "@/components/shell/site-footer";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { landingFocus } from "@/features/landing/landing-links";
import { NauticalChart } from "@/features/landing/nautical-chart";
import { Tilt, TiltGlare } from "@/features/landing/tilt";
import { routes } from "@/lib/routes";

/** What Sancle keeps in order: the four things the landing walks through. */
const FEATURES = [
  { num: "01", title: "Calendario por medio día", text: "Recambios a la vista, sin pisarse." },
  { num: "02", title: "Documentos de cada reserva", text: "DNI, contrato y seña, en privado." },
  { num: "03", title: "Cobros y neto del mes", text: "Gastos y roturas, descontados." },
  { num: "04", title: "Propiedades y equipo", text: "Con quien te ayuda a administrar." },
];

const rise = "motion-safe:animate-rise";

/**
 * 404, in the site's own terms: a booking ticket with no dates, because the page isn't on the
 * calendar. "Volver al inicio" works for everyone: the proxy sends a session to its
 * properties and anyone else to the landing.
 */
export function NotFoundPage() {
  return (
    <div className="flex min-h-[calc(100dvh-6px)] flex-col">
      <section className="relative flex-1 overflow-hidden border-b border-line">
        <NauticalChart />
        <div className="relative mx-auto box-border flex max-w-[1360px] flex-col gap-12 px-4 pt-[22px] pb-16 sm:px-8 lg:pb-20">
          <header className="flex items-center justify-between gap-4">
            <Link
              href={routes.home()}
              className={`flex items-center gap-3 rounded-logo text-ink no-underline ${landingFocus}`}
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
            <ThemeToggle />
          </header>

          <div className="grid items-center gap-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-16">
            <main className="flex flex-col gap-7">
              <p className={`m-0 section-label text-accent-strong ${rise}`}>
                Error 404 · Página no encontrada
              </p>
              <h1
                className={`m-0 max-w-[12ch] font-display text-[clamp(48px,7.6vw,112px)] leading-[0.92] font-extrabold tracking-[-0.045em] text-balance ${rise} motion-safe:[animation-delay:80ms]`}
              >
                Esta página no está en el calendario
              </h1>
              <p
                className={`m-0 max-w-[520px] text-lg leading-relaxed text-ink-2 sm:text-xl ${rise} motion-safe:[animation-delay:200ms]`}
              >
                Puede que el enlace esté incompleto o que lo que buscabas se haya borrado. Lo demás
                sigue en su lugar: tus reservas, cobros, gastos y huéspedes.
              </p>
              <div
                className={`flex flex-wrap items-center gap-x-6 gap-y-3 ${rise} motion-safe:[animation-delay:300ms]`}
              >
                <Link
                  href={routes.home()}
                  className={`inline-flex h-[58px] items-center gap-2.5 rounded-full bg-accent-strong px-[30px] text-[17px] font-semibold text-on-accent no-underline shadow-cta transition-colors hover:text-on-accent hover:brightness-95 ${landingFocus}`}
                >
                  Volver al inicio
                  <ArrowRightIcon />
                </Link>
                <Link
                  href={routes.properties()}
                  className={`flex min-h-11 items-center rounded-md text-[15px] font-semibold ${landingFocus}`}
                >
                  Ir a mis propiedades
                </Link>
              </div>
            </main>

            <LostTicket />
          </div>
        </div>
      </section>

      <section
        aria-labelledby="que-hace"
        className="mx-auto box-border w-full max-w-[1360px] px-4 pt-12 pb-12 sm:px-8"
      >
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
          <h2
            id="que-hace"
            className="m-0 font-display text-[clamp(24px,2.6vw,32px)] leading-tight font-extrabold tracking-[-0.025em]"
          >
            Sancle ordena tus alquileres de temporada
          </h2>
          <Link href={routes.home()} className={`text-[15px] font-semibold ${landingFocus}`}>
            Conocé cómo funciona
          </Link>
        </div>
        <ol className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map((feature) => (
            <li
              key={feature.num}
              className="flex flex-col gap-1.5 rounded-card-sm border border-line bg-card p-5"
            >
              <span className="font-display text-sm font-bold text-accent-strong tabular-nums">
                {feature.num}
              </span>
              <span className="font-display text-lg leading-snug font-bold tracking-[-0.01em]">
                {feature.title}
              </span>
              <span className="text-[15px] text-ink-3">{feature.text}</span>
            </li>
          ))}
        </ol>
      </section>

      <SiteFooter />
    </div>
  );
}

/**
 * The booking ticket from the booking sheet (ENTRA / N noches / SALE, tear line, side bites),
 * for a stay that doesn't exist. Decorative: the heading already says it.
 */
function LostTicket() {
  return (
    <div
      aria-hidden="true"
      className="mx-auto w-full max-w-[440px] motion-safe:animate-rise motion-safe:[animation-delay:250ms]"
    >
      <Tilt className="relative py-6">
        <div className="relative rotate-[-2.5deg] rounded-[22px] bg-inverse text-on-inverse shadow-panel">
          <TiltGlare />
          <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-1">
            <div>
              <div className="text-[11px] tracking-[0.1em] text-on-inverse-muted uppercase">
                Reserva #0404
              </div>
              <div className="mt-1.5 font-display text-[26px] leading-none font-extrabold tracking-[-0.02em]">
                Página perdida
              </div>
            </div>
            <span className="mt-0.5 h-3.5 w-[30px] shrink-0 rounded-[7px] stripes-owner" />
          </div>
          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-6 pt-5 pb-6">
            <Stub label="Entra" time="15:00 h" />
            <div className="rounded-full border border-dashed border-ticket-dash px-3 py-1.5 text-center text-sm whitespace-nowrap">
              404 noches
            </div>
            <Stub label="Sale" time="10:00 h" align="right" />
          </div>
          <div className="relative">
            <div className="mx-4 border-t-2 border-dashed border-ticket-rule" />
            <span className="absolute -top-[10px] -left-[10px] size-5 rounded-full bg-page" />
            <span className="absolute -top-[10px] -right-[10px] size-5 rounded-full bg-page" />
          </div>
          <div className="grid grid-cols-3 gap-3 px-6 pt-4 pb-6">
            <Amount label="Total" value="—" />
            <Amount label="Seña" value="—" />
            <Amount label="Saldo" value="$ 0" highlight />
          </div>
        </div>

        {/* The stamp, floating in front of the ticket when it tilts. */}
        <div className="absolute right-2 -bottom-1 translate-z-[50px] rotate-[7deg] rounded-xl border-[2.5px] border-accent bg-card/90 px-3.5 py-2 text-center font-display text-[15px] leading-tight font-extrabold tracking-[0.06em] text-accent-strong uppercase shadow-float backdrop-blur-sm">
          Sin fechas
          <span className="block text-[11px] font-bold tracking-[0.12em] text-ink-3">
            No figura en el calendario
          </span>
        </div>
      </Tilt>
    </div>
  );
}

function Stub({
  label,
  time,
  align = "left",
}: {
  label: string;
  time: string;
  align?: "left" | "right";
}) {
  return (
    <div className={align === "right" ? "text-right" : undefined}>
      <div className="text-[11px] tracking-[0.1em] text-on-inverse-muted uppercase">{label}</div>
      <div className="mt-1 font-display text-[22px] font-bold">¿?</div>
      <div className="text-xs text-on-inverse-muted">{time}</div>
    </div>
  );
}

function Amount({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div>
      <div className="text-[11px] tracking-[0.08em] text-on-inverse-muted uppercase">{label}</div>
      <div
        className={`mt-[3px] text-base font-semibold ${highlight ? "text-on-inverse-accent" : ""}`}
      >
        {value}
      </div>
    </div>
  );
}
