"use client";

import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";

import { defaultStay } from "@/domain/date-range";

import { DateRangePicker } from "./date-range-picker";
import { usePublishDraftRange } from "./draft-range";

import { CloseIcon, SwapIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, FormError, MoneyInput, TextArea, TextInput } from "@/components/ui/field";
import { TogglePills } from "@/components/ui/toggle-pills";
import { useRepository } from "@/data/hooks";
import { adjacentStays } from "@/domain/booking";
import { bookingInputSchema, type BookingFormValues } from "@/domain/booking-input";
import { findContactByName } from "@/domain/contacts";
import type { BookingColor } from "@/domain/colors";
import type { Booking, BookingStatus } from "@/domain/model";
import { useGuestName, useProperty, useMoney } from "@/features/property/property-context";
import {
  daysBetween,
  parsePlainDate,
  yearMonthOf,
  type PlainDate,
  type YearMonth,
} from "@/lib/dates";
import { formatShortDate } from "@/lib/format";
import { routes } from "@/lib/routes";

import { STATUS_LABEL } from "./booking-style";
import { ColorSwatches } from "./color-swatches";
import { GuestNameInput } from "./guest-name-input";

type FormState = {
  status: BookingStatus;
  guestName: string;
  phone: string;
  email: string;
  checkIn: string;
  checkOut: string;
  guests: string;
  nightlyRate: string;
  deposit: string;
  /** Until the deposit is edited by hand it follows the nightly rate (one night, the custom). */
  depositFollowsRate: boolean;
  useCustomTotal: boolean;
  customTotal: string;
  color: BookingColor;
  notes: string;
};

const STATUS_OPTIONS = (["confirmed", "deposit_pending", "owner_use"] as const).map((value) => ({
  value,
  label: STATUS_LABEL[value],
}));

const toInt = (value: string) => (value.trim() === "" ? 0 : Number(value));

function initialState(
  booking: Booking | undefined,
  contact: { name: string; phone: string | null; email: string | null } | undefined,
  checkIn: PlainDate,
  others: readonly Booking[],
  suggestedRate: number | null,
): FormState {
  if (!booking) {
    return {
      status: "confirmed",
      guestName: "",
      phone: "",
      email: "",
      ...defaultStay(checkIn, others),
      guests: "2",
      nightlyRate: suggestedRate === null ? "" : String(suggestedRate),
      deposit: suggestedRate === null ? "" : String(suggestedRate),
      depositFollowsRate: true,
      useCustomTotal: false,
      customTotal: "",
      color: "sea",
      notes: "",
    };
  }
  return {
    status: booking.status,
    guestName: contact?.name ?? "",
    phone: contact?.phone ?? "",
    email: contact?.email ?? "",
    checkIn: booking.checkIn,
    checkOut: booking.checkOut,
    guests: String(booking.guests),
    nightlyRate: String(booking.nightlyRate),
    deposit: booking.deposit ? String(booking.deposit) : "",
    depositFollowsRate: false,
    useCustomTotal: booking.customTotal !== null,
    customTotal: booking.customTotal === null ? "" : String(booking.customTotal),
    color: booking.color,
    notes: booking.notes ?? "",
  };
}

export function BookingForm({
  booking,
  defaultCheckIn,
  month,
}: {
  booking?: Booking;
  defaultCheckIn: PlainDate;
  month: YearMonth;
}) {
  const money = useMoney();
  const router = useRouter();
  const repository = useRepository();
  const { property, data } = useProperty();
  const guestName = useGuestName();
  const editing = booking !== undefined;

  const [form, setForm] = useState<FormState>(() =>
    initialState(
      booking,
      data.contacts.find((c) => c.id === booking?.contactId),
      defaultCheckIn,
      data.bookings,
      property.suggestedNightlyRate,
    ),
  );
  // Tapping another free day while the new-booking form is open moves its dates there and
  // keeps everything else already typed.
  const [shownCheckIn, setShownCheckIn] = useState(defaultCheckIn);
  if (!booking && defaultCheckIn !== shownCheckIn) {
    setShownCheckIn(defaultCheckIn);
    setForm((current) => ({ ...current, ...defaultStay(defaultCheckIn, data.bookings) }));
  }
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const set = (patch: Partial<FormState>) => {
    setForm((current) => ({ ...current, ...patch }));
    setError(null);
  };

  const ownerUse = form.status === "owner_use";
  const checkIn = parsePlainDate(form.checkIn);
  const checkOut = parsePlainDate(form.checkOut);
  const nightCount = checkIn && checkOut ? daysBetween(checkIn, checkOut) : 0;
  usePublishDraftRange(checkIn ?? null, checkOut ?? null);
  const otherStays = data.bookings.filter((b) => b.id !== booking?.id);
  const suggested = toInt(form.nightlyRate) * Math.max(nightCount, 0);
  const finalTotal =
    form.useCustomTotal && form.customTotal !== "" ? toInt(form.customTotal) : suggested;
  const difference = finalTotal - suggested;

  const match = findContactByName(data.contacts, form.guestName);
  const previousStays = match
    ? data.guestStays.filter((b) => b.contactId === match.id && b.id !== booking?.id).length
    : 0;

  const adjacent =
    checkIn && checkOut && nightCount > 0
      ? adjacentStays({ id: booking?.id, checkIn, checkOut }, data.bookings)
      : { before: undefined, after: undefined };
  const turnoverParts = [
    adjacent.before &&
      checkIn &&
      `el ${formatShortDate(checkIn)} sale ${guestName(adjacent.before)} a las ${property.checkOutTime} y entra esta reserva a las ${property.checkInTime}`,
    adjacent.after &&
      checkOut &&
      `el ${formatShortDate(checkOut)} esta reserva sale a las ${property.checkOutTime} y entra ${guestName(adjacent.after)} a las ${property.checkInTime}`,
  ].filter(Boolean);

  const close = () => {
    router.push(routes.calendar(property.slug, { month, booking: booking?.id }), { scroll: false });
  };

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const values: BookingFormValues = ownerUse
      ? {
          status: "owner_use",
          checkIn: form.checkIn,
          checkOut: form.checkOut,
          guests: toInt(form.guests),
          notes: form.notes,
        }
      : {
          status: form.status as Exclude<BookingStatus, "owner_use">,
          guestName: form.guestName,
          phone: form.phone,
          email: form.email,
          checkIn: form.checkIn,
          checkOut: form.checkOut,
          guests: toInt(form.guests),
          nightlyRate: toInt(form.nightlyRate),
          deposit: toInt(form.deposit),
          customTotal:
            form.useCustomTotal && form.customTotal !== "" ? toInt(form.customTotal) : null,
          color: form.color,
          notes: form.notes,
        };

    const parsed = bookingInputSchema.safeParse(values);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Revisá los datos de la reserva.");
      return;
    }
    if (parsed.data.guests > property.maxGuests) {
      setError(tooManyGuests(property.maxGuests));
      return;
    }

    setSaving(true);
    const result = await repository.saveBooking({
      propertyId: property.id,
      bookingId: booking?.id,
      input: parsed.data,
    });
    setSaving(false);

    if (!result.ok) {
      setError(
        result.error.kind === "too_many_guests"
          ? tooManyGuests(result.error.max)
          : result.error.kind === "overlap"
            ? `Se superpone con ${guestName(result.error.with)} (${formatShortDate(result.error.with.checkIn)} → ${formatShortDate(result.error.with.checkOut)}). Entrar el mismo día que otro sale sí se puede.`
            : "No encontramos esa reserva. Puede que se haya eliminado.",
      );
      return;
    }
    router.push(
      routes.calendar(property.slug, {
        month: yearMonthOf(result.value.checkIn),
        booking: result.value.id,
      }),
      { scroll: false },
    );
  }

  return (
    <form
      onSubmit={(event) => void onSubmit(event)}
      noValidate
      className="flex flex-col gap-3.5 rounded-[22px] border border-line bg-card p-[22px]"
    >
      <div className="flex items-center justify-between">
        <h2 className="font-display text-2xl font-extrabold">
          {editing ? "Editar reserva" : "Nueva reserva"}
        </h2>
        <Button variant="soft" size="icon" aria-label="Cerrar" onClick={close}>
          <CloseIcon size={18} />
        </Button>
      </div>

      <TogglePills
        label="Tipo de reserva"
        shape="box"
        stretch
        options={STATUS_OPTIONS}
        value={form.status}
        onChange={(status) => {
          set({ status });
        }}
      />

      {!ownerUse && (
        <div className="flex flex-col gap-3.5">
          <Field
            label="Huésped titular"
            hint={
              !form.guestName.trim()
                ? "Si ya se hospedó, elegilo de la lista."
                : match
                  ? `Contacto agendado · ${String(previousStays)} ${previousStays === 1 ? "estadía previa" : "estadías previas"}`
                  : "Se agenda como contacto nuevo al guardar."
            }
            hintTone={!form.guestName.trim() ? "muted" : match ? "positive" : "warning"}
          >
            <GuestNameInput
              names={data.contacts.map((c) => c.name)}
              value={form.guestName}
              onChange={(name) => {
                const contact = findContactByName(data.contacts, name);
                set({
                  guestName: name,
                  ...(contact && {
                    phone: form.phone || (contact.phone ?? ""),
                    email: form.email || (contact.email ?? ""),
                  }),
                });
              }}
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Teléfono">
              <TextInput
                type="tel"
                value={form.phone}
                placeholder="+54 9 …"
                onChange={(e) => {
                  set({ phone: e.target.value });
                }}
              />
            </Field>
            <Field label="Email">
              <TextInput
                type="email"
                value={form.email}
                placeholder="opcional"
                onChange={(e) => {
                  set({ email: e.target.value });
                }}
              />
            </Field>
          </div>
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)_76px] gap-3">
        <div className="flex min-w-0 flex-col gap-1.5 text-[13px] font-semibold text-ink-2">
          <label htmlFor="booking-dates">Fechas</label>
          <DateRangePicker
            id="booking-dates"
            checkIn={checkIn ?? null}
            checkOut={checkOut ?? null}
            others={otherStays}
            fallbackMonth={month}
            checkInTime={property.checkInTime}
            checkOutTime={property.checkOutTime}
            onChange={(nextCheckIn, nextCheckOut) => {
              set({ checkIn: nextCheckIn, checkOut: nextCheckOut });
            }}
          />
        </div>
        <Field label="Personas">
          <TextInput
            type="number"
            inputMode="numeric"
            min={1}
            max={property.maxGuests}
            value={form.guests}
            onChange={(e) => {
              set({ guests: e.target.value });
            }}
          />
        </Field>
      </div>

      {turnoverParts.length > 0 && (
        <div className="flex items-start gap-2 rounded-input bg-notice-bg px-3 py-2.5 text-[13px] leading-[1.45] text-notice-fg">
          <SwapIcon size={16} className="mt-px flex-none text-cat-damage" />
          <span>Recambio en el mismo día: {turnoverParts.join("; ")}.</span>
        </div>
      )}

      {!ownerUse && (
        <div className="flex flex-col gap-3 rounded-[14px] border border-track bg-subtle p-3.5">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Precio por noche">
              <MoneyInput
                symbol={money.symbol}
                value={form.nightlyRate}
                onValueChange={(nightlyRate) => {
                  set(
                    form.depositFollowsRate
                      ? { nightlyRate, deposit: nightlyRate }
                      : { nightlyRate },
                  );
                }}
              />
            </Field>
            <Field label="Seña" hint={form.depositFollowsRate ? "Una noche" : undefined}>
              <MoneyInput
                symbol={money.symbol}
                value={form.deposit}
                onValueChange={(deposit) => {
                  set({ deposit, depositFollowsRate: false });
                }}
              />
            </Field>
          </div>
          <div className="flex items-baseline justify-between gap-2.5 text-sm">
            <span className="text-ink-2">
              {nightCount > 0
                ? `${money.format(toInt(form.nightlyRate))} × ${String(nightCount)} ${nightCount === 1 ? "noche" : "noches"}`
                : "Elegí las fechas"}
            </span>
            <span className="font-display text-[22px] font-extrabold text-ink">
              {money.format(finalTotal)}
            </span>
          </div>
          <Checkbox
            label="Usar un total personalizado"
            checked={form.useCustomTotal}
            onChange={(e) => {
              set({
                useCustomTotal: e.target.checked,
                customTotal: e.target.checked ? form.customTotal || String(suggested) : "",
              });
            }}
          />
          {form.useCustomTotal && (
            <Field
              label="Total acordado"
              hint={
                form.customTotal === ""
                  ? `Tarifa sugerida: ${money.format(suggested)}`
                  : difference === 0
                    ? "Igual a la tarifa por noche"
                    : difference < 0
                      ? `Descuento de ${money.format(-difference)} sobre ${money.format(suggested)}`
                      : `Recargo de ${money.format(difference)} sobre ${money.format(suggested)}`
              }
            >
              <MoneyInput
                symbol={money.symbol}
                className="border-positive"
                value={form.customTotal}
                onValueChange={(customTotal) => {
                  set({ customTotal });
                }}
              />
            </Field>
          )}
        </div>
      )}

      {!ownerUse && (
        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-semibold text-ink-2">Color en el calendario</span>
          <ColorSwatches
            value={form.color}
            onChange={(color) => {
              set({ color });
            }}
          />
        </div>
      )}

      <Field label="Notas">
        <TextArea
          rows={2}
          value={form.notes}
          placeholder="Mascotas, hora de llegada, auto…"
          onChange={(e) => {
            set({ notes: e.target.value });
          }}
        />
      </Field>

      {error && <FormError>{error}</FormError>}

      <Button type="submit" variant="ink" size="lg" disabled={saving}>
        {editing ? "Guardar cambios" : "Guardar reserva"}
      </Button>
    </form>
  );
}

function tooManyGuests(max: number) {
  return `En esta propiedad entran hasta ${String(max)} ${max === 1 ? "persona" : "personas"}. Lo podés cambiar en los ajustes.`;
}
