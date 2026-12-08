"use client";

import { useOptimistic, useState, useTransition, type SubmitEvent } from "react";

import { Button } from "@/components/ui/button";
import { Checkbox, Field, FormError, TextInput } from "@/components/ui/field";
import { SectionCard } from "@/components/ui/section-card";
import { TogglePills } from "@/components/ui/toggle-pills";
import type { TeamView } from "@/data/server/team";
import {
  cancelTeamInvitationAction,
  inviteTeamAction,
  resendTeamInvitationAction,
  setTeamAccessAction,
} from "@/data/server/team-actions";
import type { MemberRole } from "@/domain/permissions";
import { ROLE_HINT, ROLE_LABEL } from "@/domain/property";
import { joinNames } from "@/domain/team";
import { cn } from "@/lib/cn";
import type { PlainDate } from "@/lib/dates";
import { formatDateWithYear, initials } from "@/lib/format";
import { formText } from "@/lib/form";

type Properties = TeamView["properties"];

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

  return (
    <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-[22px]">
        <SectionCard className="p-[22px]">
          <h2 className="font-display text-[22px] font-extrabold">Personas</h2>
          <p className="mb-2 text-[13px] text-ink-3">
            Marcá a qué propiedades entra cada uno. El cambio es inmediato.
          </p>
          {team.people.length === 0 ? (
            <p className="py-3 text-sm text-ink-4">
              Todavía no sumaste a nadie. Invitá a alguien con el formulario.
            </p>
          ) : (
            <ul className="flex flex-col">
              {team.people.map((person) => (
                <PersonRow key={person.userId} person={person} properties={team.properties} />
              ))}
            </ul>
          )}
        </SectionCard>

        {team.invitations.length > 0 && (
          <SectionCard className="p-[22px]">
            <h2 className="mb-2 font-display text-[22px] font-extrabold">
              Invitaciones pendientes
            </h2>
            <ul className="flex flex-col">
              {team.invitations.map((invitation) => (
                <InvitationRow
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
  );
}

function Avatar({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-10 shrink-0 items-center justify-center rounded-full bg-track-chip text-sm font-bold"
    >
      {initials(name)}
    </span>
  );
}

function PersonRow({
  person,
  properties,
}: {
  person: TeamView["people"][number];
  properties: Properties;
}) {
  const [, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  // Flip the box right away; it reverts on its own if the server says no.
  const [access, setAccess] = useOptimistic(
    person.access,
    (current, change: { propertyId: string; enabled: boolean }) =>
      change.enabled
        ? { ...current, [change.propertyId]: "admin" as const }
        : Object.fromEntries(Object.entries(current).filter(([id]) => id !== change.propertyId)),
  );

  return (
    <li className="flex flex-col gap-3 border-b border-line-soft py-4 last:border-b-0">
      <div className="flex items-center gap-3">
        <Avatar name={person.name} />
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold">{person.name}</div>
          <div className="truncate text-[13px] text-ink-3">{person.email}</div>
        </div>
      </div>
      <ul
        aria-label={`Propiedades de ${person.name}`}
        className="flex flex-wrap gap-2 sm:pl-[52px]"
      >
        {properties.map((property) => {
          const role = access[property.id];
          if (role === "owner") {
            return (
              <li
                key={property.id}
                className="flex min-h-11 items-center gap-2 rounded-full bg-neutral-chip px-3.5 text-sm font-semibold text-neutral-chip-fg"
              >
                {property.name}
                <span className="font-normal">· propietario</span>
              </li>
            );
          }
          const checked = role === "admin";
          return (
            <li key={property.id}>
              <label
                className={cn(
                  "flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors has-focus-visible:outline-2 has-focus-visible:outline-positive",
                  checked
                    ? "border-positive bg-positive-bg text-positive-fg"
                    : "border-line-strong text-ink-3 hover:bg-hover",
                )}
              >
                <input
                  type="checkbox"
                  className="size-[18px] accent-positive"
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
                {property.name}
              </label>
            </li>
          );
        })}
      </ul>
      {error && (
        <div className="sm:pl-[52px]">
          <FormError>{error}</FormError>
        </div>
      )}
    </li>
  );
}

function InvitationRow({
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

  return (
    <li className="flex flex-wrap items-center gap-3 border-b border-line-soft py-3 last:border-b-0">
      <Avatar name={invitation.email} />
      <div className="min-w-0 flex-[1_1_220px]">
        <div className="truncate font-semibold">{invitation.email}</div>
        <div className="text-[13px] text-ink-3">
          {ROLE_LABEL[invitation.role]} de {names} ·{" "}
          {invitation.expired ? (
            <span className="text-warning-fg">vencida</span>
          ) : (
            <>vence el {formatDateWithYear(invitation.expiresAt.slice(0, 10) as PlainDate)}</>
          )}
        </div>
      </div>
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
        <Button
          variant="danger"
          size="sm"
          disabled={pending}
          onClick={() => {
            if (!window.confirm(`¿Cancelar la invitación de ${invitation.email}?`)) return;
            start(() => cancelTeamInvitationAction(invitation.batchId));
          }}
        >
          Cancelar
        </Button>
      </div>
      {notice &&
        (notice.ok ? (
          <p role="status" className="basis-full text-[13px] text-positive-fg">
            {notice.text}
          </p>
        ) : (
          <div className="basis-full">
            <FormError>{notice.text}</FormError>
          </div>
        ))}
    </li>
  );
}

function InviteForm({ properties }: { properties: Properties }) {
  const [role, setRole] = useState<MemberRole>("admin");
  const [selected, setSelected] = useState<string[]>(() =>
    properties.length === 1 ? properties.map((p) => p.id) : [],
  );
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = formText(new FormData(form), "email");
    start(async () => {
      const result = await inviteTeamAction({ email, role, propertyIds: selected });
      if (!result.ok) {
        setError(result.error);
        setSentTo(null);
        return;
      }
      setError(null);
      setSentTo(email.trim());
      form.reset();
      setSelected(properties.length === 1 ? properties.map((p) => p.id) : []);
    });
  }

  return (
    <SectionCard className="p-[22px]">
      <h2 className="mb-4 font-display text-[22px] font-extrabold">Invitar</h2>
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <Field label="Email">
          <TextInput name="email" type="email" autoComplete="off" required />
        </Field>
        <div className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-2">
          Rol
          <TogglePills
            label="Rol"
            value={role}
            onChange={setRole}
            options={[
              { value: "admin", label: ROLE_LABEL.admin },
              { value: "owner", label: ROLE_LABEL.owner },
            ]}
          />
          <span className="text-xs font-medium text-ink-4">{ROLE_HINT[role]}</span>
        </div>
        <fieldset className="flex flex-col gap-1">
          <legend className="mb-1.5 text-[13px] font-semibold text-ink-2">Propiedades</legend>
          {properties.map((property) => (
            <Checkbox
              key={property.id}
              label={property.name}
              checked={selected.includes(property.id)}
              onChange={(e) => {
                const on = e.target.checked;
                setSelected((current) =>
                  on ? [...current, property.id] : current.filter((id) => id !== property.id),
                );
                setError(null);
              }}
            />
          ))}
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
            : selected.length > 1
              ? `Invitar a ${String(selected.length)} propiedades`
              : "Enviar invitación"}
        </Button>
      </form>
    </SectionCard>
  );
}
