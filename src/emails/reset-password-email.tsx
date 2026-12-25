import { Text } from "react-email";

import { EmailLayout } from "./layout";

export function ResetPasswordEmail(props: { name: string; url: string }) {
  return (
    <EmailLayout
      preview="Elegí una contraseña nueva"
      title="Restablecer contraseña"
      action={{ label: "Elegir contraseña nueva", href: props.url }}
      reason="Recibís este mail porque alguien pidió restablecer la contraseña de tu cuenta."
    >
      <Text>Hola {props.name}, pediste cambiar tu contraseña. El enlace vence en 1 hora.</Text>
      <Text>Si no fuiste vos, ignorá este mail: tu contraseña sigue igual.</Text>
    </EmailLayout>
  );
}
