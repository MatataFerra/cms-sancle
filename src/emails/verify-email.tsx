import { Text } from "react-email";

import { EmailLayout } from "./layout";

export function VerifyEmail(props: { name: string; url: string }) {
  return (
    <EmailLayout
      preview="Confirmá tu email para entrar"
      title="Confirmá tu email"
      action={{ label: "Confirmar email", href: props.url }}
      reason="Recibís este mail porque alguien creó una cuenta con esta dirección."
    >
      <Text>Hola {props.name}, tocá el botón para confirmar que este email es tuyo y entrar.</Text>
      <Text>Si no creaste una cuenta, ignorá este mail.</Text>
    </EmailLayout>
  );
}
