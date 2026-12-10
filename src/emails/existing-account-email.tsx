import { Text } from "@react-email/components";

import { EmailLayout } from "./layout";

/**
 * Someone tried to create an account with an email that already has one. Sign-up answers the
 * same way either way (it doesn't reveal which emails exist), so the mailbox owner hears it here.
 */
export function ExistingAccountEmail(props: { name: string; url: string }) {
  return (
    <EmailLayout
      preview="Ya tenés una cuenta con este email"
      title="Ya tenés una cuenta"
      action={{ label: "Ingresar", href: props.url }}
    >
      <Text>
        Hola {props.name}, alguien (seguramente vos) intentó crear una cuenta con este email, pero
        ya tenés una. Ingresá con tu contraseña o con Google; si no la recordás, tocá
        &quot;¿Olvidaste tu contraseña?&quot; en la pantalla de ingreso.
      </Text>
      <Text>Si no fuiste vos, ignorá este mail: tu cuenta sigue igual.</Text>
    </EmailLayout>
  );
}
