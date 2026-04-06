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
  const bgColor = headerBgColor || "#1a1a2e";
  const headerStyle = {
    backgroundColor: bgColor,
    padding: headerLogoUrl ? "32px 40px" : "28px 40px",
    textAlign: "center" as const,
  };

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
                width="220"
                height="88"
                style={{ display: "block", margin: "0 auto", maxHeight: "88px", maxWidth: "220px", objectFit: "contain" }}
              />
            ) : (
              <Text style={brandName}>{shopName}</Text>
            )}
          </Section>

          {/* Thin accent line */}
          <div style={{ height: "3px", backgroundColor: bgColor, opacity: 0.15 }} />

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
              © {new Date().getFullYear()} {shopName}
            </Text>
            <Link href="https://hooklab.eu" style={{ display: "block", textDecoration: "none", marginTop: "12px" }}>
              <Img
                src={`${process.env.NEXT_PUBLIC_APP_URL ?? ""}/logo-recurrence.png`}
                alt="Récurrence — Fidélisation client simplifiée"
                width="64"
                height="64"
                style={{ display: "block", margin: "0 auto", opacity: 0.55 }}
              />
              <Text style={{ color: "#c0bfbb", fontSize: "9px", textAlign: "center", margin: "4px 0 0", letterSpacing: "0.08em", fontFamily: "Helvetica Neue, Arial, sans-serif" }}>
                Propulsé par Récurrence · hooklab.eu
              </Text>
            </Link>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

const body = {
  backgroundColor: "#f5f4f0",
  fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
  margin: 0,
  padding: 0,
};

const container = {
  backgroundColor: "#ffffff",
  margin: "40px auto",
  maxWidth: "560px",
  borderRadius: "2px",
  overflow: "hidden",
  border: "1px solid #e8e6e1",
};

const brandName = {
  color: "#e8c547",
  fontSize: "18px",
  fontWeight: "600",
  letterSpacing: "0.12em",
  margin: 0,
  textTransform: "uppercase" as const,
};

const hr = {
  borderColor: "#eeece8",
  margin: "0",
};

const footer = {
  padding: "20px 40px 28px",
  textAlign: "center" as const,
};

const footerText = {
  color: "#aaa9a5",
  fontSize: "11px",
  lineHeight: "18px",
  margin: "3px 0",
  letterSpacing: "0.01em",
};

const unsubscribeLink = {
  color: "#888885",
  textDecoration: "underline",
};
