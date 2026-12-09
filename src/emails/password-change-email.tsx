import { Text } from "@react-email/components";

import { EmailLayout } from "./layout";

export function PasswordChangeEmail(props: { name: string; url: string }) {
  return (
    <EmailLayout
      preview="Confirmá el cambio de tu contraseña"
      title="Cambio de contraseña"
      action={{ label: "Confirmar el cambio", href: props.url }}
    >
      <Text>
        Hola {props.name}, pediste cambiar tu contraseña desde tu cuenta. Para que se aplique,
        confirmalo con este enlace, con tu sesión iniciada. Vence en 1 hora.
      </Text>
      <Text>
        Si no fuiste vos, no toques el enlace y cambiá tu contraseña cuanto antes: alguien entró a
        tu cuenta. Hasta que se confirme, tu contraseña sigue igual.
      </Text>
    </EmailLayout>
  );
}
