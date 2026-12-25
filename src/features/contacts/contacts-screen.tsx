"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type SubmitEvent } from "react";

import { SearchIcon } from "@/components/icons";
import { Button, buttonClass } from "@/components/ui/button";
import { Field, TextInput } from "@/components/ui/field";
import { useRepository } from "@/data/hooks";
import { bookingTotal, nights } from "@/domain/booking";
import { contactBookings, contactStats, contactTag, duplicateNameError } from "@/domain/contacts";
import type { Contact } from "@/domain/model";
import {
  BOOKING_BG,
  bookingHex,
  bookingTextColor,
  STATUS_LABEL,
} from "@/features/bookings/booking-style";
import { useCan, useProperty, useMoney } from "@/features/property/property-context";
import { cn } from "@/lib/cn";
import { yearMonthOf } from "@/lib/dates";
import { formatDateWithYear, formatDayMonth, initials, plural } from "@/lib/format";
import { routes } from "@/lib/routes";

const NEUTRAL_AVATAR = { backgroundColor: "var(--color-cat-other)", color: "var(--color-card)" };

/** Spec §5 "Contactos": searchable list and the contact card with stay history. */
export function ContactsScreen() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { property, data, today, ownAgenda } = useProperty();
  const [query, setQuery] = useState("");

  const contacts = [...data.contacts].sort((a, b) => a.name.localeCompare(b.name, "es"));
  const q = query.trim().toLocaleLowerCase("es-AR");
  const visible = contacts.filter(
    (c) =>
      !q || `${c.name} ${c.phone ?? ""} ${c.city ?? ""}`.toLocaleLowerCase("es-AR").includes(q),
  );
  const selected = contacts.find((c) => c.id === searchParams.get("id")) ?? contacts[0];

  const avatarStyle = (contact: Contact) => {
    const last = contactStats(contact.id, data.guestStays).lastStay;
    return last
      ? { backgroundColor: bookingHex(last), color: bookingTextColor(last) }
      : NEUTRAL_AVATAR;
  };

  return (
    <div className="flex flex-wrap items-start gap-[22px]">
      <section
        aria-label="Lista de contactos"
        className="flex min-w-0 flex-[1_1_380px] flex-col gap-3.5 rounded-[22px] border border-line bg-card p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h2 className="font-display text-[22px] font-extrabold">Contactos</h2>
          <span className="text-[13px] text-ink-4">
            {ownAgenda
              ? "Se agendan solos con cada reserva"
              : "Se agendan solos con cada reserva y se comparten entre tus propiedades"}
          </span>
        </div>
        <label className="flex h-11 items-center gap-2 rounded-xl border border-line-strong px-3 focus-within:border-positive">
          <SearchIcon size={18} className="text-ink-4" />
          <input
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
            }}
            placeholder="Buscar por nombre, teléfono o ciudad"
            aria-label="Buscar contactos"
            className="h-10 min-w-0 flex-1 bg-transparent text-ink outline-none placeholder:text-ink-4"
          />
        </label>
        <div className="flex flex-col gap-1">
          {visible.map((contact) => {
            const stays = contactBookings(contact.id, data.guestStays).length;
            const tag = contactTag(contact.id, data.guestStays, today);
            return (
              <button
                key={contact.id}
                type="button"
                onClick={() => {
                  router.push(routes.contacts(property.slug, contact.id), { scroll: false });
                }}
                className={cn(
                  "flex min-h-[60px] items-center gap-3 rounded-[14px] p-2.5 text-left transition-colors hover:bg-subtle",
                  contact.id === selected?.id && "bg-selected",
                )}
              >
                <span
                  className="flex size-[42px] flex-none items-center justify-center rounded-full text-sm font-bold"
                  style={avatarStyle(contact)}
                >
                  {initials(contact.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold text-ink">{contact.name}</span>
                  <span className="mt-0.5 block truncate text-[13px] text-ink-3">
                    {[plural(stays, "estadía", "estadías"), contact.city, contact.phone]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </span>
                <span
                  className={cn(
                    "rounded-full px-[9px] py-1 text-xs font-semibold whitespace-nowrap",
                    tag.kind === "upcoming"
                      ? "bg-positive-bg text-positive-fg"
                      : "bg-muted-chip text-ink-2",
                  )}
                >
                  {tag.kind === "upcoming"
                    ? `Próxima: ${formatDayMonth(tag.checkIn)}`
                    : tag.kind === "recurring"
                      ? "Recurrente"
                      : "Pasado"}
                </span>
              </button>
            );
          })}
          {visible.length === 0 && (
            <p className="mx-1 my-2 text-sm text-ink-4">
              {contacts.length === 0
                ? "Todavía no hay contactos. Se agendan solos al guardar una reserva."
                : "No hay contactos que coincidan con la búsqueda."}
            </p>
          )}
        </div>
      </section>

      {selected && (
        <ContactCard key={selected.id} contact={selected} avatarStyle={avatarStyle(selected)} />
      )}
    </div>
  );
}

function ContactCard({
  contact,
  avatarStyle,
}: {
  contact: Contact;
  avatarStyle: React.CSSProperties;
}) {
  const money = useMoney();
  const { property, data, today } = useProperty();
  const stats = contactStats(contact.id, data.guestStays);
  const history = contactBookings(contact.id, data.guestStays).reverse();
  // Only name the house when the agenda spans more than one.
  const showProperty = new Set(data.guestStays.map((s) => s.property.slug)).size > 1;
  const firstName = contact.name.split(" ")[0] ?? contact.name;
  const canEdit = useCan("contact:update");
  const [editing, setEditing] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  // The form unmounts on save or cancel: hand keyboard focus back to "Editar".
  useEffect(() => {
    if (!editing && returnFocus.current) {
      returnFocus.current = false;
      editButton.current?.focus();
    }
  }, [editing]);

  return (
    <section
      aria-label="Ficha del contacto"
      className="flex min-w-0 flex-[999_1_560px] flex-col gap-5 rounded-[22px] border border-line bg-card p-6"
    >
      {editing ? (
        <ContactEditForm
          contact={contact}
          avatarStyle={avatarStyle}
          onDone={() => {
            returnFocus.current = true;
            setEditing(false);
          }}
        />
      ) : (
        <div className="flex flex-wrap items-center gap-[18px]">
          <span
            className="flex size-[72px] items-center justify-center rounded-[22px] font-display text-[26px] font-extrabold"
            style={avatarStyle}
          >
            {initials(contact.name)}
          </span>
          <div className="min-w-0 flex-[1_1_220px]">
            <h2 className="font-display text-[30px] leading-tight font-extrabold tracking-[-0.02em]">
              {contact.name}
            </h2>
            <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-sm">
              {contact.phone && <a href={`tel:${contact.phone}`}>{contact.phone}</a>}
              {contact.email && <a href={`mailto:${contact.email}`}>{contact.email}</a>}
              {contact.city && <span className="text-ink-3">{contact.city}</span>}
            </div>
          </div>
          <Link
            href={routes.newBooking(property.slug)}
            className={buttonClass({
              variant: "ink",
              className: "rounded-full px-[18px] no-underline",
            })}
          >
            Nueva reserva para {firstName}
          </Link>
          {canEdit && (
            <Button
              ref={editButton}
              className="rounded-full px-[18px]"
              onClick={() => {
                setEditing(true);
              }}
            >
              Editar
            </Button>
          )}
        </div>
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(150px,1fr))] gap-3">
        <Metric label="Estadías" value={String(stats.stays)} />
        <Metric label="Noches" value={String(stats.nights)} />
        <Metric label="Total facturado" value={money.format(stats.billed)} highlight />
      </div>

      <div>
        <h3 className="mb-2.5 font-display text-lg font-bold">Historial de estadías</h3>
        <div className="flex flex-col gap-2">
          {history.map((stay) => {
            const past = stay.checkOut <= today;
            const current = stay.checkIn <= today && !past;
            return (
              <Link
                key={stay.id}
                href={routes.calendar(stay.property.slug, {
                  month: yearMonthOf(stay.checkIn),
                  booking: stay.id,
                })}
                className="flex min-h-[60px] flex-wrap items-center gap-3.5 rounded-[14px] border border-track bg-card px-3.5 py-3 text-ink no-underline transition-colors hover:bg-subtle"
              >
                <span
                  className={cn(
                    "w-1.5 flex-none self-stretch rounded-[3px]",
                    BOOKING_BG[stay.color],
                  )}
                />
                <span className="min-w-0 flex-[1_1_220px]">
                  <span className="block text-[15px] font-semibold">
                    {formatDateWithYear(stay.checkIn)} → {formatDateWithYear(stay.checkOut)}
                  </span>
                  <span className="mt-0.5 block text-[13px] text-ink-3">
                    {showProperty && `${stay.property.name} · `}
                    {nights(stay)} noches · {stay.guests} personas · {STATUS_LABEL[stay.status]}
                  </span>
                </span>
                <span className="text-sm font-semibold">{money.format(bookingTotal(stay))}</span>
                <span
                  className={cn(
                    "rounded-full px-2.5 py-[5px] text-xs font-semibold",
                    past ? "bg-muted-chip text-ink-2" : "bg-positive-bg text-positive-fg",
                  )}
                >
                  {past ? "Finalizada" : current ? "En curso" : "Próxima"}
                </span>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function ContactEditForm({
  contact,
  avatarStyle,
  onDone,
}: {
  contact: Contact;
  avatarStyle: React.CSSProperties;
  onDone: () => void;
}) {
  const repository = useRepository();
  const { property, data } = useProperty();
  const [name, setName] = useState(contact.name);
  const [phone, setPhone] = useState(contact.phone ?? "");
  const [email, setEmail] = useState(contact.email ?? "");
  const [city, setCity] = useState(contact.city ?? "");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const duplicate = duplicateNameError(data.contacts, contact.id, name);
    if (duplicate) {
      setError(duplicate);
      return;
    }
    startTransition(async () => {
      const result = await repository.updateContact({
        propertyId: property.id,
        contactId: contact.id,
        input: { name, phone, email, city },
      });
      // Close inside the transition so it commits with the refreshed contact, not before it.
      startTransition(() => {
        if (result.ok) onDone();
        else setError(result.error);
      });
    });
  };

  return (
    <form onSubmit={submit} className="flex flex-wrap items-start gap-[18px]" noValidate>
      <span
        className="flex size-[72px] flex-none items-center justify-center rounded-[22px] font-display text-[26px] font-extrabold"
        style={avatarStyle}
      >
        {initials(name || contact.name)}
      </span>
      <div className="flex min-w-0 flex-[1_1_280px] flex-col gap-3">
        <h2 className="font-display text-xl font-extrabold">Editar contacto</h2>
        <Field label="Nombre">
          <TextInput
            value={name}
            onChange={(e) => {
              setName(e.target.value);
            }}
            required
            autoComplete="off"
            autoFocus
          />
        </Field>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3">
          <Field label="Teléfono">
            <TextInput
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
              }}
              autoComplete="off"
            />
          </Field>
          <Field label="Email">
            <TextInput
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
              }}
              autoComplete="off"
            />
          </Field>
          <Field label="Ciudad">
            <TextInput
              value={city}
              onChange={(e) => {
                setCity(e.target.value);
              }}
              autoComplete="off"
            />
          </Field>
        </div>
        {error && (
          <p role="alert" className="text-[13px] text-danger-fg">
            {error}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={onDone} disabled={pending}>
            Cancelar
          </Button>
          <Button type="submit" variant="ink" disabled={pending}>
            {pending ? "Guardando…" : "Guardar"}
          </Button>
        </div>
      </div>
    </form>
  );
}

function Metric({
  label,
  value,
  highlight = false,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className={cn("rounded-[14px] px-4 py-3.5", highlight ? "bg-net-bg" : "bg-page")}>
      <div
        className={cn(
          "text-xs tracking-[0.08em] uppercase",
          highlight ? "text-positive-fg" : "text-ink-4",
        )}
      >
        {label}
      </div>
      <div
        className={cn(
          "font-display font-extrabold",
          highlight ? "mt-1.5 text-2xl" : "mt-1 text-[28px]",
        )}
      >
        {value}
      </div>
    </div>
  );
}
