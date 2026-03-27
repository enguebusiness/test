import { Section, Text, Link, Button, Row, Column } from "@react-email/components";
import { TransactionalBase } from "./TransactionalBase";

interface WelcomeEmailProps {
  firstName: string;
  shopName: string;
  optinToken: string;
  appUrl: string;
  visitThreshold?: number;
  discountPct?: number;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
}

export function WelcomeEmail({
  firstName,
  shopName,
  optinToken,
  appUrl,
  visitThreshold = 10,
  discountPct = 20,
  headerBgColor,
  headerLogoUrl,
}: WelcomeEmailProps) {
  const optinUrl = `${appUrl}/api/customers/optin?token=${optinToken}`;
  const appleWalletUrl = `${appUrl}/api/wallet/apple?token=${optinToken}`;
  const googleWalletUrl = `${appUrl}/api/wallet/google?token=${optinToken}`;
  const unsubscribeUrl = `${appUrl}/unsubscribe?token=${optinToken}`;

  return (
    <TransactionalBase
      preview={`Bienvenue ${firstName} — Votre carte de fidélité ${shopName}`}
      shopName={shopName}
      unsubscribeUrl={unsubscribeUrl}
      headerBgColor={headerBgColor}
      headerLogoUrl={headerLogoUrl}
    >
      {/* Corps */}
      <Section style={content}>
        <Text style={greeting}>Bonjour {firstName},</Text>
        <Text style={paragraph}>
          Merci de votre visite chez <strong>{shopName}</strong>. Votre carte de
          fidélité est prête.
        </Text>

        {/* Règle du programme */}
        <Section style={programBox}>
          <Text style={programTitle}>Comment ça marche</Text>
          <Text style={programText}>
            Cumulez <strong>{visitThreshold} visites</strong> pour obtenir une{" "}
            <strong>remise de -{discountPct}%</strong> sur votre prochain achat.
          </Text>
        </Section>

        {/* CTA principal : confirmation opt-in */}
        <Section style={{ textAlign: "center", margin: "32px 0 16px" }}>
          <Button href={optinUrl} style={primaryButton}>
            Confirmer et activer ma carte
          </Button>
        </Section>
        <Text style={optinNote}>
          En cliquant sur ce bouton, vous confirmez votre inscription au
          programme de fidélité.
        </Text>

        {/* Wallet */}
        <Text style={walletTitle}>Ajoutez votre carte à votre téléphone</Text>
        <Row>
          <Column>
            <Link href={appleWalletUrl}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://developer.apple.com/wallet/add-to-apple-wallet-guidelines/images/en_add_to_apple_wallet_3x.png"
                alt="Ajouter à Apple Wallet"
                width="140"
                height="44"
                style={{ display: "block" }}
              />
            </Link>
          </Column>
          <Column>
            <Link href={googleWalletUrl}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="https://pay.google.com/about/static/images/social/google_wallet_logo.png"
                alt="Ajouter à Google Wallet"
                width="140"
                height="44"
                style={{ display: "block", objectFit: "contain" }}
              />
            </Link>
          </Column>
        </Row>
      </Section>
    </TransactionalBase>
  );
}

export default WelcomeEmail;

const content = { padding: "32px 40px" };

const greeting = {
  fontSize: "18px",
  fontWeight: "600",
  color: "#1a1a2e",
  margin: "0 0 16px",
};

const paragraph = {
  fontSize: "15px",
  lineHeight: "24px",
  color: "#444444",
  margin: "0 0 24px",
};

const programBox = {
  backgroundColor: "#f5f3ee",
  borderLeft: "3px solid #e8c547",
  borderRadius: "2px",
  padding: "16px 20px",
  margin: "0 0 32px",
};

const programTitle = {
  fontSize: "11px",
  fontWeight: "700",
  color: "#999999",
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const,
  margin: "0 0 8px",
};

const programText = {
  fontSize: "14px",
  lineHeight: "22px",
  color: "#1a1a2e",
  margin: 0,
};

const primaryButton = {
  backgroundColor: "#1a1a2e",
  borderRadius: "3px",
  color: "#ffffff",
  fontSize: "14px",
  fontWeight: "600",
  padding: "14px 32px",
  textDecoration: "none",
  display: "inline-block",
};

const optinNote = {
  fontSize: "12px",
  color: "#999999",
  textAlign: "center" as const,
  margin: "8px 0 32px",
};

const walletTitle = {
  fontSize: "13px",
  fontWeight: "600",
  color: "#1a1a2e",
  marginBottom: "12px",
};
