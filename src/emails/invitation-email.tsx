import { Text } from "react-email";

import { EmailLayout } from "./layout";

export function InvitationEmail(props: {
  inviterName: string;
  propertyName: string;
  roleLabel: string;
  url: string;
}) {
  return (
    <EmailLayout
      preview={`${props.inviterName} te invitó a ${props.propertyName}`}
      title={`Te invitaron a ${props.propertyName}`}
      action={{ label: "Aceptar invitación", href: props.url }}
      reason={`Recibís este mail porque ${props.inviterName} te invitó con esta dirección.`}
    >
      <Text>
        {props.inviterName} te sumó como <strong>{props.roleLabel}</strong> de {props.propertyName}{" "}
        para gestionar reservas, gastos y contactos.
      </Text>
      <Text>La invitación vence en 7 días.</Text>
    </EmailLayout>
  );
}
