"use client";

import Link from "next/link";
import { useOptimistic, useState, useTransition, type SubmitEvent } from "react";

import { CheckIcon } from "@/components/icons";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { FormError, TextInput } from "@/components/ui/field";
import { SectionCard } from "@/components/ui/section-card";
import type { TeamView } from "@/data/server/team";
import {
  cancelTeamInvitationAction,
  inviteTeamAction,
  resendTeamInvitationAction,
  setTeamAccessAction,
} from "@/data/server/team-actions";
import { BOOKING_COLORS, colorForName, textColorOn } from "@/domain/colors";
import type { MemberRole } from "@/domain/permissions";
import { ROLE_HINT, ROLE_LABEL } from "@/domain/property";
import { joinNames } from "@/domain/team";
import { cn } from "@/lib/cn";
import { daysBetween, todayInArgentina, type PlainDate } from "@/lib/dates";
import { formatDateWithYear, initials, plural } from "@/lib/format";
import { formText } from "@/lib/form";
import { routes } from "@/lib/routes";

type Properties = TeamView["properties"];
type Person = TeamView["people"][number];

const isoDate = (iso: string) => iso.slice(0, 10) as PlainDate;

/** Everyone with access to the owner's properties, toggled per property, plus invitations. */
export function TeamScreen({ team }: { team: TeamView }) {
  if (team.properties.length === 0) {
    return (
      <SectionCard className="max-w-xl p-6">
        <p className="font-display text-xl font-bold">Todavía no tenés equipo para armar</p>
        <p className="mt-1 text-sm text-ink-3">
          El equipo se arma desde las propiedades de las que sos propietario. Creá una o pedile al
          propietario que te sume como tal.
        </p>
      </SectionCard>
    );
  }

  const others = team.people.filter((p) => !p.isYou);

  return (
    <div className="flex flex-col gap-[22px]">
      <Coverage properties={team.properties} people={team.people} />

      <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1fr)_400px]">
        <div className="flex min-w-0 flex-col gap-[22px]">
          <SectionCard className="p-[22px]">
            <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              <h2 className="font-display text-[22px] font-extrabold">Personas</h2>
              <span className="text-[13px] text-ink-4">
                Marcá a qué propiedades entra cada uno. El cambio es inmediato.
              </span>
            </div>
            <ul className="mt-4 flex flex-col gap-3">
              {team.people.map((person) => (
                <PersonCard key={person.userId} person={person} properties={team.properties} />
              ))}
            </ul>
            {others.length === 0 && (
              <div className="mt-3 flex items-center gap-3 rounded-2xl border border-dashed border-line-strong px-4 py-4 text-sm text-ink-3">
                <span className="flex -space-x-2" aria-hidden="true">
                  {[0, 1, 2].map((i) => (
                    <span
                      key={i}
                      className="size-8 rounded-full border-2 border-dashed border-line-strong bg-card"
                    />
                  ))}
                </span>
                Todavía no sumaste a nadie. Invitá a quien te ayuda con las reservas.
              </div>
            )}
          </SectionCard>

          {team.invitations.length > 0 && (
            <SectionCard className="p-[22px]">
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-display text-[22px] font-extrabold">Invitaciones pendientes</h2>
                <span className="text-[13px] text-ink-4">{team.invitations.length}</span>
              </div>
              <ul className="mt-4 flex flex-col gap-3">
                {team.invitations.map((invitation) => (
                  <InvitationCard
                    key={invitation.batchId}
                    invitation={invitation}
                    properties={team.properties}
                  />
                ))}
              </ul>
            </SectionCard>
          )}
        </div>
        <div className="lg:sticky lg:top-6">
          <InviteForm properties={team.properties} />
        </div>
      </div>
    </div>
  );
}

function avatarStyle(name: string) {
  const { hex } = BOOKING_COLORS[colorForName(name)];
  return { backgroundColor: hex, color: textColorOn(hex) };
}

function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" }) {
  return (
    <span
      aria-hidden="true"
      style={avatarStyle(name)}
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-bold",
        size === "md" ? "size-11 text-sm" : "size-8 border-2 border-card text-[11px]",
      )}
    >
      {initials(name)}
    </span>
  );
}

/** One tile per property: who can get in, as stacked faces. */
function Coverage({ properties, people }: { properties: Properties; people: Person[] }) {
  return (
    <section aria-label="Acceso por propiedad">
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,260px),1fr))] gap-3.5">
        {properties.map((property) => {
          const inside = people.filter((p) => property.id in p.access);
          const admins = inside.filter((p) => p.access[property.id] === "admin").length;
          const shown = inside.slice(0, 5);
          return (
            <li key={property.id}>
              <Link
                href={routes.members(property.slug)}
                className="flex h-full flex-col gap-3 rounded-card-sm border border-line bg-card px-5 py-4 text-ink no-underline transition-colors hover:border-line-strong"
              >
                <span className="truncate font-display text-lg font-bold tracking-[-0.01em]">
                  {property.name}
                </span>
                <span className="flex items-center justify-between gap-3">
                  <span className="flex -space-x-2">
                    {shown.map((p) => (
                      <span key={p.userId} title={p.name}>
                        <Avatar name={p.name} size="sm" />
                      </span>
                    ))}
                    {inside.length > shown.length && (
                      <span className="flex size-8 items-center justify-center rounded-full border-2 border-card bg-track-chip text-[11px] font-bold">
                        +{inside.length - shown.length}
                      </span>
                    )}
                  </span>
                  <span className="text-[13px] text-ink-3">
                    {admins === 0
                      ? "Sin administradores"
                      : plural(admins, "administrador", "administradores")}
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function PersonCard({ person, properties }: { person: Person; properties: Properties }) {
  const [, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Flip the toggle right away; it reverts on its own if the server says no.
  const [access, setAccess] = useOptimistic(
    person.access,
    (current, change: { propertyId: string; enabled: boolean }) =>
      change.enabled
        ? { ...current, [change.propertyId]: "admin" as const }
        : Object.fromEntries(Object.entries(current).filter(([id]) => id !== change.propertyId)),
  );
  const count = properties.filter((p) => p.id in access).length;
  const ownsAll = properties.every((p) => access[p.id] === "owner");

  return (
    <li
      className={cn(
        "flex flex-col gap-3.5 rounded-2xl border px-4 py-4",
        person.isYou ? "border-line-soft bg-subtle" : "border-line bg-card",
      )}
    >
      <div className="flex items-center gap-3">
        <Avatar name={person.name} />
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline gap-2">
            <span className="truncate font-semibold">{person.name}</span>
            {person.isYou && <span className="text-[13px] text-ink-4">vos</span>}
          </div>
          <div className="truncate text-[13px] text-ink-3">{person.email}</div>
        </div>
        <div className="hidden text-right text-xs text-ink-4 sm:block">
          <div className="font-semibold text-ink-2">
            {ownsAll ? "Propietario" : `${String(count)} de ${String(properties.length)}`}
          </div>
          <div>desde el {formatDateWithYear(isoDate(person.joinedAt))}</div>
        </div>
      </div>
      <ul aria-label={`Propiedades de ${person.name}`} className="flex flex-wrap gap-2">
        {properties.map((property) => {
          const role = access[property.id];
          if (role === "owner" || person.isYou) {
            return (
              <li
                key={property.id}
                className="flex min-h-11 items-center gap-1.5 rounded-full bg-neutral-chip px-3.5 text-sm font-semibold text-neutral-chip-fg"
              >
                {property.name}
                {role && <span className="font-normal">· {ROLE_LABEL[role].toLowerCase()}</span>}
              </li>
            );
          }
          const checked = role === "admin";
          return (
            <li key={property.id}>
              <label
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-2 rounded-full border py-1 pr-4 pl-1.5 text-sm font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-positive",
                  checked
                    ? "border-positive bg-positive-bg text-positive-fg"
                    : "border-dashed border-line-strong text-ink-3 hover:border-solid hover:bg-hover",
                )}
              >
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={checked}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    start(async () => {
                      setAccess({ propertyId: property.id, enabled });
                      const result = await setTeamAccessAction(person.userId, property.id, enabled);
                      setError(result.ok ? null : result.error);
                    });
                  }}
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full transition-colors",
                    checked ? "bg-positive text-on-accent" : "bg-track text-transparent",
                  )}
                >
                  <CheckIcon size={16} />
                </span>
                {property.name}
              </label>
            </li>
          );
        })}
      </ul>
      {error && <FormError>{error}</FormError>}
    </li>
  );
}

function InvitationCard({
  invitation,
  properties,
}: {
  invitation: TeamView["invitations"][number];
  properties: Properties;
}) {
  const [pending, start] = useTransition();
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const names = joinNames(
    properties.filter((p) => invitation.propertyIds.includes(p.id)).map((p) => p.name),
  );
  const daysLeft = daysBetween(todayInArgentina(), isoDate(invitation.expiresAt));
  const status = invitation.expired
    ? { text: "Vencida", tone: "bg-danger-bg text-danger-fg" }
    : daysLeft <= 2
      ? {
          text: daysLeft <= 0 ? "Vence hoy" : `Vence en ${plural(daysLeft, "día", "días")}`,
          tone: "bg-warning-bg text-warning-fg",
        }
      : { text: `Vence en ${String(daysLeft)} días`, tone: "bg-muted-chip text-ink-2" };

  return (
    <li className="flex flex-col gap-3 rounded-2xl border border-dashed border-line-strong px-4 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-11 shrink-0 items-center justify-center rounded-full border-2 border-dashed border-line-strong text-sm font-bold text-ink-3"
        >
          {initials(invitation.email)}
        </span>
        <div className="min-w-0 flex-[1_1_200px]">
          <div className="truncate font-semibold">{invitation.email}</div>
          <div className="text-[13px] text-ink-3">
            {ROLE_LABEL[invitation.role]} de {names}
          </div>
        </div>
        <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", status.tone)}>
          {status.text}
        </span>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line-soft pt-3">
        <span className="text-xs text-ink-4">Enviada por {invitation.inviterName}</span>
        <div className="flex gap-1">
          <Button
            variant="outline"
            size="sm"
            disabled={pending}
            onClick={() => {
              start(async () => {
                const result = await resendTeamInvitationAction(invitation.batchId);
                setNotice(
                  result.ok
                    ? { ok: true, text: `Reenviada a ${invitation.email}.` }
                    : { ok: false, text: result.error },
                );
              });
            }}
          >
            Reenviar
          </Button>
          <ConfirmDialog
            trigger={
              <Button variant="danger" size="sm" disabled={pending}>
                Cancelar
              </Button>
            }
            title="¿Cancelar la invitación?"
            description="El link del mail deja de funcionar. Si cambiás de idea, mandás una nueva."
            details={
              <>
                <div className="font-semibold">{invitation.email}</div>
                <div className="text-[13px] text-ink-3">
                  {ROLE_LABEL[invitation.role]} de {names}
                </div>
              </>
            }
            confirmLabel="Cancelar invitación"
            pendingLabel="Cancelando…"
            onConfirm={() => cancelTeamInvitationAction(invitation.batchId)}
          />
        </div>
      </div>
      {notice &&
        (notice.ok ? (
          <p role="status" className="text-[13px] text-positive-fg">
            {notice.text}
          </p>
        ) : (
          <FormError>{notice.text}</FormError>
        ))}
    </li>
  );
}

function InviteForm({ properties }: { properties: Properties }) {
  const [role, setRole] = useState<MemberRole>("admin");
  const [email, setEmail] = useState("");
  const [selected, setSelected] = useState<string[]>(() =>
    properties.length === 1 ? properties.map((p) => p.id) : [],
  );
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  const chosen = properties.filter((p) => selected.includes(p.id));
  const allSelected = chosen.length === properties.length;

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = formText(new FormData(event.currentTarget), "email");
    start(async () => {
      const result = await inviteTeamAction({ email: value, role, propertyIds: selected });
      if (!result.ok) {
        setError(result.error);
        setSentTo(null);
        return;
      }
      setError(null);
      setSentTo(value.trim());
      setEmail("");
      setSelected(properties.length === 1 ? properties.map((p) => p.id) : []);
    });
  }

  return (
    <section
      aria-label="Invitar"
      className="overflow-hidden rounded-[22px] border border-line bg-card"
    >
      {/* Ticket head (light tint): what the person will get, as you fill the form. */}
      <div className="relative bg-net-bg px-[22px] pt-5 pb-6 text-ink">
        <h2 className="font-display text-[22px] font-extrabold">Invitar</h2>
        <p className="mt-2 text-sm leading-relaxed text-net-fg" aria-live="polite">
          {email.trim() ? (
            <strong className="font-semibold text-ink">{email.trim()}</strong>
          ) : (
            "La persona"
          )}{" "}
          va a recibir un mail para entrar{" "}
          {chosen.length > 0 ? (
            <>
              a{" "}
              <strong className="font-semibold text-ink">
                {joinNames(chosen.map((p) => p.name))}
              </strong>
            </>
          ) : (
            "a las propiedades que elijas"
          )}{" "}
          como{" "}
          <span className="font-semibold text-positive-fg">{ROLE_LABEL[role].toLowerCase()}</span>.
        </p>
        {/* Tear line with side bites, like the booking ticket. */}
        <span className="absolute inset-x-4 -bottom-px border-t-2 border-dashed border-net-line" />
        <span className="absolute -bottom-[10px] -left-[10px] size-5 rounded-full border border-line bg-card" />
        <span className="absolute -right-[10px] -bottom-[10px] size-5 rounded-full border border-line bg-card" />
      </div>

      <form onSubmit={onSubmit} className="flex flex-col gap-5 p-[22px]">
        <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-2">
          Email
          <TextInput
            name="email"
            type="email"
            autoComplete="off"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              setError(null);
            }}
          />
        </label>

        <fieldset className="flex flex-col gap-2">
          <legend className="mb-1.5 text-[13px] font-semibold text-ink-2">Rol</legend>
          {(["admin", "owner"] as const).map((value) => (
            <label
              key={value}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-2xl border px-3.5 py-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-positive",
                role === value ? "border-ink bg-subtle" : "border-line hover:bg-hover",
              )}
            >
              <input
                type="radio"
                name="role"
                value={value}
                checked={role === value}
                onChange={() => {
                  setRole(value);
                }}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2",
                  role === value ? "border-ink" : "border-line-strong",
                )}
              >
                {role === value && <span className="size-2.5 rounded-full bg-ink" />}
              </span>
              <span>
                <span className="block text-sm font-semibold text-ink">{ROLE_LABEL[value]}</span>
                <span className="mt-0.5 block text-xs text-ink-3">{ROLE_HINT[value]}</span>
              </span>
            </label>
          ))}
        </fieldset>

        <fieldset className="flex flex-col gap-2">
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <legend className="text-[13px] font-semibold text-ink-2">Propiedades</legend>
            {properties.length > 1 && (
              <button
                type="button"
                className="min-h-8 text-[13px] font-semibold text-positive-fg"
                onClick={() => {
                  setSelected(allSelected ? [] : properties.map((p) => p.id));
                  setError(null);
                }}
              >
                {allSelected ? "Ninguna" : "Todas"}
              </button>
            )}
          </div>
          {properties.map((property) => {
            const on = selected.includes(property.id);
            return (
              <label
                key={property.id}
                className={cn(
                  "flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border px-3.5 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-positive",
                  on ? "border-positive bg-positive-bg" : "border-line hover:bg-hover",
                )}
              >
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={on}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setSelected((current) =>
                      next ? [...current, property.id] : current.filter((id) => id !== property.id),
                    );
                    setError(null);
                  }}
                />
                <span
                  aria-hidden="true"
                  className={cn(
                    "flex size-6 shrink-0 items-center justify-center rounded-md border-2 transition-colors",
                    on
                      ? "border-positive bg-positive text-on-accent"
                      : "border-line-strong text-transparent",
                  )}
                >
                  <CheckIcon size={14} />
                </span>
                <span className={cn("text-sm font-semibold", on ? "text-positive-fg" : "text-ink")}>
                  {property.name}
                </span>
              </label>
            );
          })}
        </fieldset>

        {error && <FormError>{error}</FormError>}
        {sentTo && (
          <p role="status" className="rounded-input bg-net-bg px-3 py-2.5 text-[13px] text-net-fg">
            Le mandamos la invitación a {sentTo}. Vence en 7 días.
          </p>
        )}
        <Button type="submit" variant="ink" size="lg" disabled={pending}>
          {pending
            ? "Enviando…"
            : chosen.length > 1
              ? `Invitar a ${String(chosen.length)} propiedades`
              : "Enviar invitación"}
        </Button>
      </form>
    </section>
  );
}
