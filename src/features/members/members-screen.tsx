"use client";

import Link from "next/link";
import { notFound } from "next/navigation";
import { use, useState, useTransition, type SubmitEvent } from "react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, FormError, TextInput } from "@/components/ui/field";
import { SectionCard } from "@/components/ui/section-card";
import { TogglePills } from "@/components/ui/toggle-pills";
import type { MembersView } from "@/data/server/queries";
import {
  cancelInvitationAction,
  inviteMemberAction,
  removeMemberAction,
} from "@/data/server/membership-actions";
import type { MemberRole } from "@/domain/permissions";
import { ROLE_HINT, ROLE_LABEL } from "@/domain/property";
import { useProperty } from "@/features/property/property-context";
import { formatDateWithYear, initials } from "@/lib/format";
import type { PlainDate } from "@/lib/dates";
import { formText } from "@/lib/form";
import { routes } from "@/lib/routes";

export function MembersScreen({ view }: { view: Promise<MembersView | null> }) {
  const data = use(view);
  const { property } = useProperty();
  if (!data) notFound();

  return (
    <div className="grid items-start gap-[22px] lg:grid-cols-[minmax(0,1fr)_380px]">
      <SectionCard className="p-[22px]">
        <h2 className="font-display text-[22px] font-extrabold">Miembros</h2>
        <p className="mb-3 text-[13px] text-ink-3">
          Quiénes gestionan {property.name}. Para dar acceso a varias propiedades a la vez, usá{" "}
          <Link href={routes.team()}>Equipo</Link>.
        </p>
        <ul className="flex flex-col">
          {data.members.map((m) => (
            <MemberRow
              key={m.userId}
              member={m}
              isYou={m.userId === data.currentUserId}
              propertyId={property.id}
            />
          ))}
        </ul>
        {data.invitations.length > 0 && (
          <>
            <h3 className="mt-6 mb-2 section-label text-ink-4">Invitaciones pendientes</h3>
            <ul className="flex flex-col">
              {data.invitations.map((i) => (
                <InvitationRow key={i.id} invitation={i} propertyId={property.id} />
              ))}
            </ul>
          </>
        )}
      </SectionCard>
      <InviteForm propertyId={property.id} />
    </div>
  );
}

function MemberRow({
  member,
  isYou,
  propertyId,
}: {
  member: MembersView["members"][number];
  isYou: boolean;
  propertyId: string;
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 border-b border-line-soft py-3 last:border-b-0">
      <span
        aria-hidden="true"
        className="flex size-10 shrink-0 items-center justify-center rounded-full bg-track-chip text-sm font-bold"
      >
        {initials(member.name)}
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold">
          {member.name} {isYou && <span className="font-normal text-ink-4">(vos)</span>}
        </div>
        <div className="truncate text-[13px] text-ink-3">{member.email}</div>
      </div>
      <span className="rounded-full bg-neutral-chip px-2.5 py-1 text-xs font-semibold text-neutral-chip-fg">
        {ROLE_LABEL[member.role]}
      </span>
      {!isYou && (
        <ConfirmDialog
          trigger={
            <Button variant="danger" size="sm">
              Quitar
            </Button>
          }
          title={`¿Quitar a ${member.name}?`}
          description="Deja de entrar a esta propiedad en el acto. Sus reservas, gastos y documentos quedan. Para que vuelva, lo invitás de nuevo."
          details={
            <>
              <div className="font-semibold">{member.name}</div>
              <div className="text-[13px] text-ink-3">
                {member.email} · {ROLE_LABEL[member.role]}
              </div>
            </>
          }
          confirmLabel="Quitar acceso"
          pendingLabel="Quitando…"
          onConfirm={async () => {
            const result = await removeMemberAction(propertyId, member.userId);
            return result.ok ? null : result.error;
          }}
        />
      )}
    </li>
  );
}

function InvitationRow({
  invitation,
  propertyId,
}: {
  invitation: MembersView["invitations"][number];
  propertyId: string;
}) {
  const [pending, start] = useTransition();
  const [note, setNote] = useState<string | null>(null);
  return (
    <li className="flex flex-wrap items-center gap-3 border-b border-line-soft py-3 last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold">{invitation.email}</div>
        <div className="text-[13px] text-ink-3">
          {ROLE_LABEL[invitation.role]} ·{" "}
          {invitation.expired ? (
            <span className="text-warning-fg">venció</span>
          ) : (
            <>vence el {formatDateWithYear(invitation.expiresAt.slice(0, 10) as PlainDate)}</>
          )}
        </div>
        {note && <div className="mt-1 text-[13px] text-ink-3">{note}</div>}
      </div>
      <Button
        variant="ghost"
        size="sm"
        disabled={pending}
        onClick={() => {
          start(async () => {
            const result = await inviteMemberAction(propertyId, {
              email: invitation.email,
              role: invitation.role,
            });
            setNote(result.ok ? "Reenviada." : result.error);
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
          start(() => cancelInvitationAction(invitation.id));
        }}
      >
        Cancelar
      </Button>
    </li>
  );
}

function InviteForm({ propertyId }: { propertyId: string }) {
  const [role, setRole] = useState<MemberRole>("admin");
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = formText(new FormData(form), "email");
    start(async () => {
      const result = await inviteMemberAction(propertyId, { email, role });
      if (result.ok) {
        setError(null);
        setSentTo(email);
        form.reset();
      } else {
        setSentTo(null);
        setError(result.error);
      }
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
        {error && <FormError>{error}</FormError>}
        {sentTo && (
          <p role="status" className="rounded-input bg-net-bg px-3 py-2.5 text-[13px] text-net-fg">
            Le mandamos la invitación a {sentTo}. Vence en 7 días.
          </p>
        )}
        <Button type="submit" variant="ink" size="lg" disabled={pending}>
          {pending ? "Enviando…" : "Enviar invitación"}
        </Button>
      </form>
    </SectionCard>
  );
}
