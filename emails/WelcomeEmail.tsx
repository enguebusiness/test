import { Section, Text, Button, Img } from "@react-email/components";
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

  // Reward description
  let rewardDesc: string;
  if (rewardType === "voucher_fixed") {
    const base = `un bon de ${rewardAmountEuros ?? "?"}€`;
    rewardDesc = rewardMinPurchaseEuros
      ? `${base} dès ${rewardMinPurchaseEuros}€ d'achat`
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
        <Text style={greeting}>Bonjour {firstName},</Text>
        <Text style={paragraph}>
          Merci de votre visite chez <strong>{shopName}</strong>. Votre carte
          de fidélité est prête — confirmez votre inscription pour l'activer.
        </Text>

        {/* Programme */}
        <Section style={{ ...programBox, borderLeftColor: brandColor }}>
          <Text style={programTitle}>Comment ça marche</Text>
          <Text style={programText}>
            Cumulez <strong>{visitThreshold} visite{visitThreshold > 1 ? "s" : ""}</strong> pour
            obtenir <strong>{rewardDesc}</strong>.
          </Text>
        </Section>

        {/* CTA opt-in */}
        <Section style={{ textAlign: "center" as const, margin: "32px 0 12px" }}>
          <Button
            href={optinUrl}
            style={{ ...primaryButton, backgroundColor: brandColor }}
          >
            Confirmer et activer ma carte
          </Button>
        </Section>
        <Text style={optinNote}>
          En cliquant sur ce bouton, vous confirmez votre inscription au
          programme de fidélité.
        </Text>

        {/* Google Wallet uniquement */}
        <Section style={walletSection}>
          <Text style={walletTitle}>Ajoutez votre carte à votre téléphone</Text>
          <a href={googleWalletUrl} style={walletButtonLink}>
            <Img
              src="https://pay.google.com/intl/fr_fr/about/images/google-wallet-badge.png"
              alt="Ajouter à Google Wallet"
              width="180"
              height="52"
              style={{ display: "block" }}
            />
          </a>
          <Text style={walletNote}>
            Compatible Android · disponible dans Google Wallet
          </Text>
        </Section>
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
  margin: "0 0 24px",
  letterSpacing: "0.01em",
};

const programBox = {
  backgroundColor: "#f5f3ee",
  borderLeft: "3px solid #1a1a2e",
  borderRadius: "2px",
  padding: "16px 20px",
  margin: "0 0 0",
};

const programTitle = {
  fontSize: "10px",
  fontWeight: "700",
  color: "#aaa9a5",
  letterSpacing: "0.1em",
  textTransform: "uppercase" as const,
  margin: "0 0 6px",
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
  display: "inline-block" as const,
};

const optinNote = {
  fontSize: "11px",
  color: "#aaa9a5",
  textAlign: "center" as const,
  margin: "0 0 32px",
};

const walletSection = {
  borderTop: "1px solid #eeece8",
  paddingTop: "24px",
  textAlign: "center" as const,
};

const walletTitle = {
  fontSize: "11px",
  fontWeight: "600",
  color: "#666663",
  letterSpacing: "0.04em",
  margin: "0 0 14px",
};

const walletButtonLink = {
  display: "inline-block",
};

const walletNote = {
  fontSize: "10px",
  color: "#aaa9a5",
  margin: "10px 0 0",
};
