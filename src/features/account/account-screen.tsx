"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type SubmitEvent } from "react";

import { authClient } from "@/auth/auth-client";
import { CheckIcon } from "@/components/icons";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, FormError, TextInput } from "@/components/ui/field";
import { PasswordField } from "@/components/ui/password-field";
import { SettingsSection } from "@/components/ui/settings-section";
import { deactivateAccountAction } from "@/data/server/account-actions";
import { requestPasswordChangeAction } from "@/data/server/password-actions";
import type { AccountView } from "@/data/server/queries";
import { MAX_PASSWORD, MIN_PASSWORD } from "@/domain/account";
import { formText } from "@/lib/form";
import { hardNavigate } from "@/lib/navigate";
import { routes } from "@/lib/routes";

/** Your name, your password and deactivating the account. */
export function AccountScreen({ view }: { view: AccountView }) {
  return (
    <div className="flex flex-col gap-[22px]">
      <ProfileSection name={view.user.name} email={view.user.email} />
      <PasswordSection hasPassword={view.hasPassword} email={view.user.email} />
      <DeactivateSection blockers={view.blockers} />
    </div>
  );
}

function Saved() {
  return (
    <span role="status" className="flex items-center gap-1.5 text-sm text-ink-3">
      <CheckIcon size={16} className="text-positive-fg" />
      Guardado
    </span>
  );
}

function ProfileSection({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [pending, start] = useTransition();

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const next = formText(new FormData(event.currentTarget), "name").trim();
    setError(null);
    setSaved(false);
    if (next.length < 2) {
      setError("Poné un nombre de al menos 2 letras.");
      return;
    }
    start(async () => {
      const result = await authClient.updateUser({ name: next });
      if (result.error) {
        setError("No pudimos guardar tu nombre. Probá de nuevo.");
        return;
      }
      setSaved(true);
      router.refresh();
    });
  }

  return (
    <SettingsSection
      id="perfil"
      title="Perfil"
      description="Tu nombre lo ven las personas con las que compartís propiedades y aparece en las invitaciones que mandás."
    >
      <form
        onSubmit={onSubmit}
        onChange={() => {
          setSaved(false);
        }}
        className="flex flex-col gap-4"
      >
        <Field label="Nombre">
          <TextInput name="name" required maxLength={120} defaultValue={name} />
        </Field>
        <Field label="Email" hint="Es con el que entrás; no se puede cambiar.">
          <span className="flex h-11 items-center truncate rounded-input border border-line-soft bg-subtle px-3.5 text-sm font-medium text-ink-3">
            {email}
          </span>
        </Field>
        {error && <FormError>{error}</FormError>}
        <div className="flex items-center gap-3">
          <Button type="submit" variant="ink" disabled={pending}>
            {pending ? "Guardando…" : "Guardar cambios"}
          </Button>
          {saved && <Saved />}
        </div>
      </form>
    </SettingsSection>
  );
}

function PasswordSection({ hasPassword, email }: { hasPassword: boolean; email: string }) {
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, start] = useTransition();

  if (!hasPassword) {
    return (
      <SettingsSection id="contrasena" title="Contraseña" description="Cómo entrás a Sancle.">
        <p className="rounded-xl bg-subtle px-4 py-3.5 text-sm text-ink-3">
          Entrás con Google, así que no tenés una contraseña en Sancle. Si querés una, usá
          &ldquo;¿Olvidaste tu contraseña?&rdquo; en la pantalla de ingreso.
        </p>
      </SettingsSection>
    );
  }

  function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const current = formText(data, "current");
    const next = formText(data, "next");
    setError(null);
    setSent(false);
    if (next.length < MIN_PASSWORD) {
      setError(`La contraseña nueva tiene que tener al menos ${String(MIN_PASSWORD)} caracteres.`);
      return;
    }
    if (next !== formText(data, "repeat")) {
      setError("Las contraseñas nuevas no coinciden.");
      return;
    }
    start(async () => {
      const result = await requestPasswordChangeAction({ current, next });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      form.reset();
      setSent(true);
    });
  }

  return (
    <SettingsSection
      id="contrasena"
      title="Contraseña"
      description="Por seguridad, el cambio se confirma desde tu email. Al confirmarlo se cierra tu sesión en los otros dispositivos."
    >
      <form onSubmit={onSubmit} className="flex flex-col gap-4">
        <PasswordField
          label="Contraseña actual"
          name="current"
          required
          autoComplete="current-password"
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <PasswordField
            label="Contraseña nueva"
            name="next"
            required
            minLength={MIN_PASSWORD}
            maxLength={MAX_PASSWORD}
            autoComplete="new-password"
            hint={`Al menos ${String(MIN_PASSWORD)} caracteres.`}
          />
          <PasswordField
            label="Repetila"
            name="repeat"
            required
            minLength={MIN_PASSWORD}
            maxLength={MAX_PASSWORD}
            autoComplete="new-password"
          />
        </div>
        {error && <FormError>{error}</FormError>}
        {sent && (
          <p
            role="status"
            className="rounded-xl bg-positive-bg px-4 py-3.5 text-sm text-positive-fg"
          >
            Te mandamos un mail a <strong>{email}</strong>. Abrí el enlace con tu sesión iniciada
            para confirmar el cambio; vence en 1 hora. Hasta entonces, tu contraseña sigue igual.
          </p>
        )}
        <div>
          <Button type="submit" variant="ink" disabled={pending}>
            {pending ? "Enviando…" : "Cambiar contraseña"}
          </Button>
        </div>
      </form>
    </SettingsSection>
  );
}

function DeactivateSection({ blockers }: { blockers: string[] }) {
  return (
    <SettingsSection
      id="desactivar"
      title="Desactivar cuenta"
      tone="danger"
      description="Se cierra tu sesión en todos lados y no vas a poder usar Sancle hasta que vuelvas a entrar y la reactives. No se borra nada."
    >
      <div className="flex flex-col gap-4">
        {blockers.length > 0 ? (
          <div className="rounded-xl bg-warning-bg px-4 py-3.5 text-sm text-warning-fg">
            Sos el único propietario de <strong>{blockers.join(", ")}</strong>, donde trabajan otras
            personas. Antes de desactivar tu cuenta, invitá a alguien como propietario o quitá a los
            demás miembros.
          </div>
        ) : (
          <ul className="flex list-disc flex-col gap-1 rounded-xl bg-subtle py-3.5 pr-4 pl-8 text-sm text-ink-3">
            <li>Tus propiedades, reservas y contactos quedan como están.</li>
            <li>Los demás miembros siguen trabajando normalmente.</li>
            <li>Para volver, entrá con tu email y confirmá que querés reactivarla.</li>
          </ul>
        )}
        <div>
          <ConfirmDialog
            trigger={
              <Button
                variant="danger"
                className="border border-danger/40"
                disabled={blockers.length > 0}
              >
                Desactivar mi cuenta
              </Button>
            }
            title="¿Desactivar tu cuenta?"
            description="Se cierra tu sesión en todos tus dispositivos. Podés reactivarla cuando quieras volviendo a entrar."
            confirmLabel="Desactivar"
            pendingLabel="Desactivando…"
            onConfirm={async () => {
              const error = await deactivateAccountAction();
              if (!error) hardNavigate(routes.signIn());
              return error;
            }}
          />
        </div>
      </div>
    </SettingsSection>
  );
}
