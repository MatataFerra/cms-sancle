import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from "react-email";
import type { ReactNode } from "react";

// Email clients don't support CSS variables; these mirror the light theme tokens.
const colors = {
  page: "#f2f5f4",
  card: "#ffffff",
  ink: "#10282e",
  muted: "#4f6468",
  accent: "#e2622e",
};

export function EmailLayout({
  preview,
  title,
  children,
  action,
}: {
  preview: string;
  title: string;
  children: ReactNode;
  action: { label: string; href: string };
}) {
  return (
    <Html lang="es">
      <Head />
      <Preview>{preview}</Preview>
      {/* The library marks the body as English unless told otherwise. */}
      <Body
        lang="es"
        style={{ backgroundColor: colors.page, fontFamily: "Inter, Arial, sans-serif", margin: 0 }}
      >
        <Section style={{ height: 6, backgroundColor: colors.accent }} />
        <Container
          style={{
            backgroundColor: colors.card,
            borderRadius: 20,
            margin: "32px auto",
            maxWidth: 480,
            padding: 32,
          }}
        >
          <Heading as="h1" style={{ color: colors.ink, fontSize: 24, margin: "0 0 16px" }}>
            {title}
          </Heading>
          <Section style={{ color: colors.ink, fontSize: 15, lineHeight: "22px" }}>
            {children}
          </Section>
          <Button
            href={action.href}
            style={{
              backgroundColor: colors.ink,
              borderRadius: 12,
              color: "#ffffff",
              display: "inline-block",
              fontSize: 15,
              fontWeight: 600,
              marginTop: 16,
              padding: "12px 20px",
            }}
          >
            {action.label}
          </Button>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 24 }}>
            Si el botón no funciona, copiá este enlace en el navegador: {action.href}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
