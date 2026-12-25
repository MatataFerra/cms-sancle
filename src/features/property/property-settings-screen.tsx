"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useTransition,
  type ChangeEvent,
  type SubmitEvent,
} from "react";

import { ArrowRightIcon, CheckIcon, TrashIcon, UploadIcon, UsersIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, FormError, Select, TextInput } from "@/components/ui/field";
import { MoneyInput } from "@/components/ui/money-input";
import { TogglePills } from "@/components/ui/toggle-pills";
import { SectionCard } from "@/components/ui/section-card";
import { SettingsSection } from "@/components/ui/settings-section";
import {
  confirmPropertyPhotoAction,
  deletePropertyAction,
  preparePropertyPhotoAction,
  removePropertyPhotoAction,
  updatePropertyAction,
  updatePropertySettingsAction,
} from "@/data/server/property-actions";
import {
  clockOptions,
  CURRENCIES,
  CURRENCY_LABEL,
  formatHours,
  GUEST_LIMIT,
  turnoverGapHours,
  type Currency,
  type PropertySettings,
} from "@/domain/property-settings";
import { confirmsPropertyName } from "@/domain/property-delete";
import { useCan, useProperty } from "@/features/property/property-context";
import { cn } from "@/lib/cn";
import { formText } from "@/lib/form";
import { currencySymbol, formatMoney, plural } from "@/lib/format";
import { hardNavigate } from "@/lib/navigate";
import { shrinkToJpeg } from "@/lib/shrink-image";
import { routes } from "@/lib/routes";

import { PropertyPhoto } from "./property-photo";

const SECTIONS = [
  { id: "datos", label: "Datos" },
  { id: "foto", label: "Foto" },
  { id: "moneda", label: "Moneda y tarifa" },
  { id: "estadias", label: "Estadías" },
  { id: "temporada", label: "Temporada" },
  { id: "accesos", label: "Accesos" },
  { id: "borrar", label: "Borrar propiedad" },
] as const;

/** Owner-only settings of the current property, one card per topic. */
export function PropertySettingsScreen() {
  const { property } = useProperty();
  const canEdit = useCan("property:update");
  const canDelete = useCan("property:delete");

  if (!canEdit) {
    return (
      <SectionCard className="p-[22px] text-sm text-ink-3">
        Solo los propietarios pueden cambiar los ajustes de la propiedad.
      </SectionCard>
    );
  }

  return (
    <div className="flex flex-col gap-8 pt-2">
      <div>
        <h1 className="font-display text-[34px] leading-[1.05] font-extrabold tracking-[-0.03em] sm:text-[44px]">
          Ajustes
        </h1>
        <p className="mt-2 text-base text-ink-3">
          Cómo se ve y quién gestiona {property.name}. Solo lo ven los propietarios.
        </p>
      </div>

      <div className="grid items-start gap-[22px] lg:grid-cols-[200px_minmax(0,1fr)]">
        <nav aria-label="Secciones de ajustes" className="hidden lg:sticky lg:top-6 lg:block">
          <ul className="flex flex-col gap-0.5 border-l border-line">
            {SECTIONS.filter((s) => s.id !== "borrar" || canDelete).map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className={cn(
                    "-ml-px flex min-h-11 items-center border-l-2 border-transparent pl-4 text-sm font-medium text-ink-2 no-underline hover:border-line-strong hover:text-ink",
                    section.id === "borrar" && "text-danger-fg hover:border-danger/50",
                  )}
                >
                  {section.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex min-w-0 flex-col gap-[22px]">
          <DetailsSection />
          <PhotoSection />
          <MoneySection />
          <StaysSection />
          <SeasonSection />
          <AccessSection />
          {canDelete && <DangerSection />}
        </div>
      </div>
    </div>
  );
}

function DetailsSection() {
  const { property } = useProperty();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setError(null);
    setSaved(false);
    start(async () => {
      const result = await updatePropertyAction(property.id, {
        name: formText(form, "name"),
        description: formText(form, "description"),
      });
      if (result) setError(result);
      else setSaved(true);
    });
  }

  return (
    <SettingsSection
      id="datos"
      title="Datos"
      description="El nombre y la descripción aparecen en el encabezado y en tu lista de propiedades."
    >
      <form
        onSubmit={onSubmit}
        className="flex flex-col gap-4"
        onChange={() => {
          setSaved(false);
        }}
      >
        <Field label="Nombre">
          <TextInput name="name" required maxLength={80} defaultValue={property.name} />
        </Field>
        <Field label="Descripción (opcional)" hint="Aparece debajo del nombre.">
          <TextInput
            name="description"
            maxLength={160}
            defaultValue={property.description ?? ""}
            placeholder="Temporada 2026–27"
          />
        </Field>
        <Field
          label="Dirección"
          hint="No cambia al renombrar, así los links que ya compartiste siguen andando."
        >
          <span className="flex h-11 items-center truncate rounded-input border border-line-soft bg-subtle px-3.5 text-sm font-medium text-ink-3">
            /propiedades/{property.slug}
          </span>
        </Field>
        {error && <FormError>{error}</FormError>}
        <div className="flex items-center gap-3">
          <Button type="submit" variant="ink" disabled={pending}>
            {pending ? "Guardando…" : "Guardar cambios"}
          </Button>
          {saved && (
            <span role="status" className="flex items-center gap-1.5 text-sm text-ink-3">
              <CheckIcon size={16} className="text-positive-fg" />
              Guardado
            </span>
          )}
        </div>
      </form>
    </SettingsSection>
  );
}

type PhotoStatus =
  | { kind: "idle" }
  | { kind: "working"; label: string; preview: string | null }
  | { kind: "error"; message: string };

function PhotoSection() {
  const { property } = useProperty();
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<PhotoStatus>({ kind: "idle" });
  const [removing, startRemove] = useTransition();
  const busy = status.kind === "working" || removing;
  const preview = status.kind === "working" ? status.preview : null;

  // The local preview's object URL lives only while it's shown.
  useEffect(
    () => () => {
      if (preview) URL.revokeObjectURL(preview);
    },
    [preview],
  );

  async function upload(file: File) {
    setStatus({ kind: "working", label: "Preparando la foto…", preview: null });
    let photo: Blob;
    try {
      photo = await shrinkToJpeg(file);
    } catch {
      setStatus({
        kind: "error",
        message: "No pudimos leer esa imagen. Probá con una foto JPG o PNG.",
      });
      return;
    }
    setStatus({ kind: "working", label: "Subiendo…", preview: URL.createObjectURL(photo) });
    const prepared = await preparePropertyPhotoAction(property.id, photo.size);
    if (!prepared.ok) {
      setStatus({ kind: "error", message: prepared.error });
      return;
    }
    const sent = await fetch(prepared.url, {
      method: "PUT",
      headers: prepared.headers,
      body: photo,
    }).then(
      (response) => response.ok,
      () => false,
    );
    const error = sent
      ? await confirmPropertyPhotoAction(property.id, prepared.id, photo.size)
      : "No se pudo subir la foto. Revisá tu conexión y probá de nuevo.";
    setStatus(error ? { kind: "error", message: error } : { kind: "idle" });
  }

  function onPick(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (file) void upload(file);
  }

  const hasPhoto = property.photoId !== null || preview !== null;

  return (
    <SettingsSection
      id="foto"
      title="Foto"
      description="Opcional. Ayuda a reconocer la propiedad en tu lista y en el encabezado. La achicamos antes de subirla, así carga rápido."
    >
      <div className="flex flex-col gap-4">
        <div className="relative aspect-[16/9] w-full max-w-[440px] overflow-hidden rounded-xl border border-line bg-subtle">
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local preview of the upload
            <img src={preview} alt="" className="size-full object-cover" />
          ) : property.photoId ? (
            <PropertyPhoto property={property} className="size-full" />
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-2 text-ink-3">
              <span className="flex size-11 items-center justify-center rounded-full bg-track">
                <UploadIcon size={18} />
              </span>
              <span className="text-sm">Todavía no tiene foto</span>
            </div>
          )}
          {status.kind === "working" && (
            <div
              role="status"
              className="absolute inset-x-0 bottom-0 bg-scrim px-4 py-2.5 text-sm font-semibold text-white"
            >
              {status.label}
            </div>
          )}
        </div>

        {status.kind === "error" && <FormError>{status.message}</FormError>}

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            className="sr-only"
            tabIndex={-1}
            aria-hidden="true"
            onChange={onPick}
          />
          <Button
            variant="ink"
            disabled={busy}
            onClick={() => {
              inputRef.current?.click();
            }}
          >
            <UploadIcon size={16} />
            {hasPhoto ? "Cambiar foto" : "Subir foto"}
          </Button>
          {property.photoId && status.kind !== "working" && (
            <Button
              variant="ghost"
              disabled={busy}
              onClick={() => {
                setStatus({ kind: "idle" });
                startRemove(() => removePropertyPhotoAction(property.id));
              }}
            >
              {removing ? "Quitando…" : "Quitar foto"}
            </Button>
          )}
        </div>
      </div>
    </SettingsSection>
  );
}

/** Saves a slice of the property settings; the server leaves the other fields alone. */
function useSaveSettings() {
  const { property } = useProperty();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();
  function save(patch: Partial<PropertySettings>) {
    setError(null);
    setSaved(false);
    start(async () => {
      const result = await updatePropertySettingsAction(property.id, patch);
      if (result) setError(result);
      else setSaved(true);
    });
  }
  return {
    save,
    pending,
    error,
    saved,
    reset: () => {
      setSaved(false);
    },
  };
}

function SaveRow({ pending, saved }: { pending: boolean; saved: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <Button type="submit" variant="ink" disabled={pending}>
        {pending ? "Guardando…" : "Guardar cambios"}
      </Button>
      {saved && (
        <span role="status" className="flex items-center gap-1.5 text-sm text-ink-3">
          <CheckIcon size={16} className="text-positive-fg" />
          Guardado
        </span>
      )}
    </div>
  );
}

function MoneySection() {
  const { property } = useProperty();
  const { save, pending, error, saved, reset } = useSaveSettings();
  const [currency, setCurrency] = useState<Currency>(property.currency);
  const [rate, setRate] = useState(
    property.suggestedNightlyRate === null ? "" : String(property.suggestedNightlyRate),
  );
  const changedCurrency = currency !== property.currency;

  return (
    <SettingsSection
      id="moneda"
      title="Moneda y tarifa"
      description="En qué moneda se muestran los montos de esta propiedad y con qué tarifa arrancan las reservas nuevas."
    >
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          save({ currency, suggestedNightlyRate: rate === "" ? null : Number(rate) });
        }}
      >
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-ink-2">Moneda</span>
          <TogglePills
            label="Moneda"
            options={CURRENCIES.map((value) => ({ value, label: CURRENCY_LABEL[value] }))}
            value={currency}
            onChange={(next) => {
              setCurrency(next);
              reset();
            }}
          />
          <span
            className={cn(
              "text-xs font-medium",
              changedCurrency ? "text-warning-fg" : "text-ink-4",
            )}
          >
            {changedCurrency
              ? `Los montos ya cargados no se convierten: ${formatMoney(100000, property.currency)} pasa a mostrarse como ${formatMoney(100000, currency)}.`
              : "Solo cambia cómo se muestran los montos; nada se convierte."}
          </span>
        </div>
        <Field
          label="Tarifa por noche sugerida (opcional)"
          hint="Se completa sola en cada reserva nueva. La podés cambiar en cada una."
        >
          <MoneyInput
            symbol={currencySymbol(currency)}
            value={rate}
            onValueChange={(digits) => {
              setRate(digits);
              reset();
            }}
            placeholder="Sin tarifa sugerida"
            className="max-w-[260px]"
          />
        </Field>
        {error && <FormError>{error}</FormError>}
        <SaveRow pending={pending} saved={saved} />
      </form>
    </SettingsSection>
  );
}

function StaysSection() {
  const { property } = useProperty();
  const { save, pending, error, saved, reset } = useSaveSettings();
  const [checkInTime, setCheckInTime] = useState(property.checkInTime);
  const [checkOutTime, setCheckOutTime] = useState(property.checkOutTime);
  const [maxGuests, setMaxGuests] = useState(String(property.maxGuests));
  const gap = turnoverGapHours(checkOutTime, checkInTime);

  return (
    <SettingsSection
      id="estadias"
      title="Estadías"
      description="Horarios de entrada y salida y cuántas personas entran. Se usan en el calendario, las fichas y los recambios."
    >
      <form
        className="flex flex-col gap-4"
        onChange={reset}
        onSubmit={(event) => {
          event.preventDefault();
          save({ checkInTime, checkOutTime, maxGuests: Number(maxGuests) });
        }}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Entrada desde">
            <ClockSelect value={checkInTime} onChange={setCheckInTime} />
          </Field>
          <Field label="Salida hasta">
            <ClockSelect value={checkOutTime} onChange={setCheckOutTime} />
          </Field>
          <Field label="Máximo de personas">
            <TextInput
              type="number"
              inputMode="numeric"
              required
              min={1}
              max={GUEST_LIMIT}
              value={maxGuests}
              onChange={(event) => {
                setMaxGuests(event.target.value);
              }}
            />
          </Field>
        </div>
        <p
          className={cn(
            "rounded-xl px-3.5 py-2.5 text-[13px]",
            gap > 0 ? "bg-subtle text-ink-3" : "bg-warning-bg text-warning-fg",
          )}
        >
          {gap > 0
            ? `En un recambio quedan ${formatHours(gap)} para limpiar entre la salida y la entrada.`
            : "La entrada es antes o a la misma hora que la salida: en un recambio no queda tiempo para limpiar."}
        </p>
        {error && <FormError>{error}</FormError>}
        <SaveRow pending={pending} saved={saved} />
      </form>
    </SettingsSection>
  );
}

const MONTH_NAMES = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
] as const;

function SeasonSection() {
  const { property } = useProperty();
  const { save, pending, error, saved, reset } = useSaveSettings();
  const [seasonStartMonth, setSeasonStartMonth] = useState(String(property.seasonStartMonth));
  const [seasonEndMonth, setSeasonEndMonth] = useState(String(property.seasonEndMonth));

  return (
    <SettingsSection
      id="temporada"
      title="Temporada"
      description="Los meses de la temporada alta. El calendario suma la ocupación y el neto de la temporada además de los del mes. Puede cruzar el año, por ejemplo de noviembre a marzo."
    >
      <form
        className="flex flex-col gap-4"
        onChange={reset}
        onSubmit={(event) => {
          event.preventDefault();
          save({
            seasonStartMonth: Number(seasonStartMonth),
            seasonEndMonth: Number(seasonEndMonth),
          });
        }}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Desde">
            <MonthSelect value={seasonStartMonth} onChange={setSeasonStartMonth} />
          </Field>
          <Field label="Hasta">
            <MonthSelect value={seasonEndMonth} onChange={setSeasonEndMonth} />
          </Field>
        </div>
        {error && <FormError>{error}</FormError>}
        <SaveRow pending={pending} saved={saved} />
      </form>
    </SettingsSection>
  );
}

function MonthSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <Select
      required
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
    >
      {MONTH_NAMES.map((name, index) => (
        <option key={name} value={String(index + 1)}>
          {name}
        </option>
      ))}
    </Select>
  );
}

function AccessSection() {
  const { property } = useProperty();
  const links = [
    {
      href: routes.members(property.slug),
      title: "Miembros e invitaciones",
      hint: `Quiénes gestionan ${property.name} y con qué rol.`,
    },
    {
      href: routes.team(),
      title: "Equipo",
      hint: "Dar o quitar acceso a varias de tus propiedades a la vez.",
    },
  ];
  return (
    <SettingsSection
      id="accesos"
      title="Accesos"
      description="Los administradores cargan reservas, gastos y contactos, pero no ven el resultado del mes ni pueden borrar."
    >
      <ul className="flex flex-col gap-2">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="group flex min-h-16 items-center gap-3.5 rounded-xl border border-line px-4 py-3 text-ink no-underline transition-colors hover:bg-hover"
            >
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-full bg-track"
              >
                <UsersIcon size={18} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{link.title}</span>
                <span className="block text-[13px] text-ink-3">{link.hint}</span>
              </span>
              <ArrowRightIcon
                size={16}
                className="shrink-0 text-ink-3 transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
              />
            </Link>
          </li>
        ))}
      </ul>
    </SettingsSection>
  );
}

function DangerSection() {
  const { property, data, ownAgenda } = useProperty();
  const [typed, setTyped] = useState("");
  const matches = confirmsPropertyName(typed, property.name);

  const losses = [
    plural(data.bookings.length, "reserva", "reservas"),
    plural(data.payments.length, "pago", "pagos"),
    plural(data.documents.length, "documento", "documentos"),
    plural(data.expenses.length, "gasto", "gastos"),
    plural(data.events.length, "evento", "eventos"),
    ...(ownAgenda ? [plural(data.contacts.length, "contacto", "contactos")] : []),
  ];

  return (
    <SettingsSection
      id="borrar"
      title="Borrar propiedad"
      tone="danger"
      description={
        ownAgenda
          ? "No se puede deshacer. Nadie más va a poder verla. Sus contactos son solo de esta propiedad y se borran con ella."
          : "No se puede deshacer. Nadie más va a poder verla. Tus contactos quedan en tu agenda para tus otras propiedades."
      }
    >
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-line-soft bg-subtle px-4 py-3.5">
          <p className="section-label text-ink-4">Se borra para siempre</p>
          <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm font-medium text-ink sm:grid-cols-3">
            {losses.map((loss) => (
              <li key={loss}>{loss}</li>
            ))}
          </ul>
          <p className="mt-2 text-[13px] text-ink-3">Y también sus miembros e invitaciones.</p>
        </div>
        <div>
          <ConfirmDialog
            trigger={
              <Button
                variant="danger"
                className="border border-danger/40"
                onClick={() => {
                  setTyped("");
                }}
              >
                <TrashIcon size={16} />
                Borrar propiedad
              </Button>
            }
            title={`¿Borrar ${property.name}?`}
            description={`Se borran ${losses.join(", ")}, sus miembros e invitaciones. Escribí el nombre de la propiedad para confirmar.`}
            details={
              <label className="flex flex-col gap-1.5">
                <span className="text-[13px] text-ink-3">
                  Escribí <strong className="text-ink">{property.name}</strong>
                </span>
                <TextInput
                  value={typed}
                  autoComplete="off"
                  spellCheck={false}
                  onChange={(event) => {
                    setTyped(event.target.value);
                  }}
                />
              </label>
            }
            confirmLabel="Borrar para siempre"
            pendingLabel="Borrando…"
            confirmDisabled={!matches}
            onConfirm={async () => {
              const error = await deletePropertyAction(property.id, typed);
              // A full load: every cached view of this property is gone with it.
              if (!error) hardNavigate(routes.properties());
              return error;
            }}
          />
        </div>
      </div>
    </SettingsSection>
  );
}

/** Check-in/out in 24-hour format: a native time input follows the browser's 12/24h locale. */
function ClockSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <Select
      required
      value={value}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      className="tabular-nums"
    >
      {clockOptions(value).map((time) => (
        <option key={time} value={time}>
          {time} h
        </option>
      ))}
    </Select>
  );
}
