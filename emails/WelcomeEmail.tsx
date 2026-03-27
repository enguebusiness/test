import { Section, Text, Button, Hr } from "@react-email/components";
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
  rewardType?: "voucher_pct" | "gift" | "voucher_fixed";
  rewardLabel?: string | null;
  rewardAmountEuros?: number | null;
  rewardMinPurchaseEuros?: number | null;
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
  rewardType = "voucher_pct",
  rewardLabel,
  rewardAmountEuros,
  rewardMinPurchaseEuros,
}: WelcomeEmailProps) {
  const optinUrl = `${appUrl}/api/customers/optin?token=${optinToken}`;
  const googleWalletUrl = `${appUrl}/api/wallet/google?token=${optinToken}`;
  const unsubscribeUrl = `${appUrl}/unsubscribe?token=${optinToken}`;

  const brandColor = headerBgColor || "#1a1a2e";

  // Description de la récompense selon le type
  let rewardDesc: string;
  if (rewardType === "voucher_fixed") {
    const base = `un bon de ${rewardAmountEuros ?? "?"}€`;
    rewardDesc = rewardMinPurchaseEuros
      ? `${base} dès ${rewardMinPurchaseEuros}\u00a0€ d'achat`
      : `${base} offert`;
  } else if (rewardType === "gift") {
    rewardDesc = rewardLabel || "une récompense exclusive";
  } else {
    rewardDesc = rewardLabel || `une remise de -${discountPct}%`;
  }

  return (
    <TransactionalBase
      preview={`Bienvenue ${firstName} — Votre carte de fidélité ${shopName}`}
      shopName={shopName}
      unsubscribeUrl={unsubscribeUrl}
      headerBgColor={headerBgColor}
      headerLogoUrl={headerLogoUrl}
    >
      <Section style={content}>

        {/* Salutation */}
        <Text style={greeting}>Bonjour {firstName},</Text>
        <Text style={paragraph}>
          Merci de votre visite chez <strong>{shopName}</strong>. Votre carte
          de fidélité est prête — confirmez votre inscription pour l'activer.
        </Text>

        {/* Programme — encadré couleur boutique */}
        <Section
          style={{
            ...programBox,
            borderLeft: `3px solid ${brandColor}`,
            borderTop: `1px solid ${brandColor}22`,
            borderRight: `1px solid ${brandColor}22`,
            borderBottom: `1px solid ${brandColor}22`,
          }}
        >
          <Text style={programTitle}>Comment ça marche</Text>
          <Text style={{ ...programText, color: brandColor === "#1a1a2e" ? "#1a1a2e" : "#1a1a2e" }}>
            Cumulez{" "}
            <strong>{visitThreshold} visite{visitThreshold > 1 ? "s" : ""}</strong>{" "}
            pour obtenir <strong>{rewardDesc}</strong>.
          </Text>
        </Section>

        {/* CTA confirmation opt-in */}
        <Section style={{ textAlign: "center" as const, margin: "28px 0 10px" }}>
          <Button
            href={optinUrl}
            style={{ ...ctaButton, backgroundColor: brandColor }}
          >
            Confirmer et activer ma carte
          </Button>
        </Section>
        <Text style={optinNote}>
          En confirmant, vous activez votre programme de fidélité.
        </Text>

        {/* Google Wallet */}
        <Hr style={divider} />
        <Text style={walletTitle}>Ajoutez votre carte à votre téléphone</Text>
        <Section style={{ textAlign: "center" as const, margin: "0 0 8px" }}>
          <Button href={googleWalletUrl} style={googleWalletButton}>
            Ajouter à Google Wallet
          </Button>
        </Section>
        <Text style={walletNote}>Compatible Android · Google Wallet</Text>

      </Section>
    </TransactionalBase>
  );
}

export default WelcomeEmail;

/* ─── Styles ─────────────────────────────────────────────────────────────── */

const content = { padding: "36px 40px 32px" };

const greeting = {
  fontSize: "20px",
  fontWeight: "400",
  fontStyle: "italic",
  color: "#1a1a2e",
  margin: "0 0 12px",
  letterSpacing: "0.01em",
};

const paragraph = {
  fontSize: "14px",
  lineHeight: "22px",
  color: "#666663",
  margin: "0 0 20px",
  letterSpacing: "0.01em",
};

const programBox = {
  backgroundColor: "#f8f7f4",
  borderRadius: "3px",
  padding: "16px 20px",
  margin: "0 0 0",
};

const programTitle = {
  fontSize: "10px",
  fontWeight: "700",
  color: "#aaa9a5",
  letterSpacing: "0.12em",
  textTransform: "uppercase" as const,
  margin: "0 0 6px",
};

const programText = {
  fontSize: "14px",
  lineHeight: "22px",
  color: "#1a1a2e",
  margin: 0,
};

const ctaButton = {
  backgroundColor: "#1a1a2e",
  borderRadius: "3px",
  color: "#ffffff",
  fontSize: "14px",
  fontWeight: "600",
  padding: "14px 32px",
  textDecoration: "none",
  display: "inline-block" as const,
  letterSpacing: "0.02em",
};

const optinNote = {
  fontSize: "11px",
  color: "#aaa9a5",
  textAlign: "center" as const,
  margin: "0 0 0",
};

const divider = {
  borderColor: "#eeece8",
  margin: "28px 0 20px",
};

const walletTitle = {
  fontSize: "11px",
  fontWeight: "600",
  color: "#666663",
  letterSpacing: "0.04em",
  textAlign: "center" as const,
  margin: "0 0 14px",
};

const googleWalletButton = {
  backgroundColor: "#1a1a2e",
  borderRadius: "4px",
  color: "#ffffff",
  fontSize: "13px",
  fontWeight: "600",
  padding: "11px 22px",
  textDecoration: "none",
  display: "inline-block" as const,
  letterSpacing: "0.02em",
};

const walletNote = {
  fontSize: "10px",
  color: "#c8c7c3",
  textAlign: "center" as const,
  margin: "8px 0 0",
};
