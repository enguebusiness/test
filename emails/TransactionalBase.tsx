import {
  Body,
  Container,
  Head,
  Html,
  Img,
  Preview,
  Section,
  Text,
  Link,
  Hr,
} from "@react-email/components";

interface TransactionalBaseProps {
  preview: string;
  shopName: string;
  unsubscribeUrl?: string;
  children: React.ReactNode;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
}

export function TransactionalBase({
  preview,
  shopName,
  unsubscribeUrl,
  children,
  headerBgColor,
  headerLogoUrl,
}: TransactionalBaseProps) {
  const headerStyle = { ...header, backgroundColor: headerBgColor || "#1a1a2e" };

  return (
    <Html lang="fr">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={body}>
        <Container style={container}>
          {/* Header */}
          <Section style={headerStyle}>
            {headerLogoUrl ? (
              <Img
                src={headerLogoUrl}
                alt={shopName}
                width="160"
                height="52"
                style={{ display: "block", maxHeight: "52px", objectFit: "contain" }}
              />
            ) : (
              <Text style={brandName}>{shopName}</Text>
            )}
          </Section>

          {/* Content */}
          {children}

          {/* Footer */}
          <Hr style={hr} />
          <Section style={footer}>
            <Text style={footerText}>
              Vous recevez cet email car vous êtes inscrit(e) au programme de
              fidélité {shopName}.
            </Text>
            {unsubscribeUrl && (
              <Text style={footerText}>
                <Link href={unsubscribeUrl} style={unsubscribeLink}>
                  Se désinscrire
                </Link>{" "}
                · Conformément au RGPD, vos données sont traitées uniquement pour
                la gestion de votre fidélité.
              </Text>
            )}
            <Text style={footerText}>
              © {new Date().getFullYear()} {shopName} — Récurrence par Hooklab
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const body = {
  backgroundColor: "#fafaf8",
  fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
  margin: 0,
  padding: 0,
};

const container = {
  backgroundColor: "#ffffff",
  margin: "40px auto",
  maxWidth: "560px",
  borderRadius: "4px",
  overflow: "hidden",
  border: "1px solid #e5e5e5",
};

const header = {
  backgroundColor: "#1a1a2e",
  padding: "28px 40px",
};

const brandName = {
  color: "#e8c547",
  fontSize: "20px",
  fontWeight: "600",
  letterSpacing: "0.05em",
  margin: 0,
  textTransform: "uppercase" as const,
};

const hr = {
  borderColor: "#e5e5e5",
  margin: "0",
};

const footer = {
  padding: "24px 40px",
};

const footerText = {
  color: "#999999",
  fontSize: "12px",
  lineHeight: "20px",
  margin: "4px 0",
};

const unsubscribeLink = {
  color: "#666666",
};
