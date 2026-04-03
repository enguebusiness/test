import { Section, Text, Hr } from "@react-email/components";
import { TransactionalBase } from "./TransactionalBase";

interface VoucherEmailProps {
  firstName: string;
  shopName: string;
  voucherCode: string;
  discountPct: number;
  expiresAt: string;
  unsubscribeToken: string;
  appUrl: string;
  rewardType?: "voucher_pct" | "gift" | "voucher_fixed";
  rewardLabel?: string | null;
  visitThreshold?: number;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
  rewardAmountEuros?: number | null;
  rewardMinPurchaseEuros?: number | null;
}

export function VoucherEmail({
  firstName,
  shopName,
  voucherCode,
  discountPct,
  expiresAt,
  unsubscribeToken,
  appUrl,
  rewardType = "voucher_pct",
  rewardLabel,
  visitThreshold = 10,
  headerBgColor,
  headerLogoUrl,
  rewardAmountEuros,
  rewardMinPurchaseEuros,
}: VoucherEmailProps) {
  const unsubscribeUrl = `${appUrl}/unsubscribe?token=${unsubscribeToken}`;
  const expiryDate = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Europe/Paris",
  }).format(new Date(expiresAt));

  const brandColor = headerBgColor || "#1a1a2e";

  // Reward display logic
  let rewardValue: string;
  let rewardSubtitle: string | null = null;
  if (rewardType === "gift") {
    rewardValue = rewardLabel || "Un cadeau";
    rewardSubtitle = null;
  } else if (rewardType === "voucher_fixed") {
    rewardValue = `${rewardAmountEuros ?? 10}\u00a0€`;
    rewardSubtitle = rewardMinPurchaseEuros
      ? `offerts dès ${rewardMinPurchaseEuros}\u00a0€ d'achat`
      : "offerts sur votre prochain achat";
  } else {
    rewardValue = `-${discountPct}%`;
    rewardSubtitle = rewardLabel || "sur votre prochain achat";
  }

  const isGift = rewardType === "gift";

  return (
    <TransactionalBase
      preview={`${firstName}, votre récompense chez ${shopName} vous attend`}
      shopName={shopName}
      unsubscribeUrl={unsubscribeUrl}
      headerBgColor={headerBgColor}
      headerLogoUrl={headerLogoUrl}
    >
      {/* Intro */}
      <Section style={content}>
        <Text style={greeting}>
          Chère {firstName},
        </Text>
        <Text style={paragraph}>
          Pour vous remercier de votre fidélité, nous vous offrons
          en exclusivité :
        </Text>
      </Section>

      {/* Voucher block */}
      <Section style={{ ...voucherOuter, backgroundColor: brandColor }}>
        {/* Eyebrow */}
        <Text style={eyebrow}>
          {isGift ? "VOTRE CADEAU" : "VOTRE RÉCOMPENSE"}
        </Text>

        {/* Big reward value */}
        <Text style={rewardValueStyle}>{rewardValue}</Text>
        {rewardSubtitle && (
          <Text style={rewardSubtitleStyle}>{rewardSubtitle}</Text>
        )}

        {/* Thin separator */}
        <div style={divider} />

        {/* Code */}
        {!isGift && (
          <>
            <Text style={codeLabel}>CODE</Text>
            <div style={codeBoxStyle}>
              <Text style={codeValue}>{voucherCode}</Text>
            </div>
          </>
        )}

        {/* Expiry */}
        <Text style={expiryText}>Valable jusqu'au {expiryDate}</Text>
      </Section>

      {/* Instructions */}
      <Section style={contentBottom}>
        <Hr style={hrLight} />
        <Text style={instructions}>
          {isGift
            ? `Mentionnez ce bon lors de votre prochaine visite en boutique. Il est valable une seule fois.`
            : `Présentez ce code en boutique lors de votre prochain achat. Ce bon est à usage unique et ne peut être combiné avec d'autres offres.`}
        </Text>
      </Section>
    </TransactionalBase>
  );
}

export default VoucherEmail;

/* ─── Styles ─────────────────────────────────────────────────────────────── */

const content = {
  padding: "36px 40px 0",
};

const contentBottom = {
  padding: "0 40px 32px",
};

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
  margin: "0 0 28px",
  letterSpacing: "0.01em",
};

const voucherOuter = {
  padding: "40px 40px 32px",
  textAlign: "center" as const,
};

const eyebrow = {
  fontSize: "10px",
  fontWeight: "700",
  color: "#e8c547",
  letterSpacing: "0.18em",
  textTransform: "uppercase" as const,
  margin: "0 0 16px",
};

const rewardValueStyle = {
  fontSize: "64px",
  fontWeight: "700",
  color: "#ffffff",
  margin: "0 0 6px",
  lineHeight: "1",
  letterSpacing: "-0.02em",
};

const rewardSubtitleStyle = {
  fontSize: "13px",
  color: "rgba(255,255,255,0.65)",
  margin: "0 0 28px",
  letterSpacing: "0.02em",
  fontStyle: "italic",
};

const divider = {
  height: "1px",
  backgroundColor: "rgba(255,255,255,0.15)",
  margin: "0 auto 24px",
  maxWidth: "200px",
};

const codeLabel = {
  fontSize: "10px",
  fontWeight: "700",
  color: "#e8c547",
  letterSpacing: "0.18em",
  textTransform: "uppercase" as const,
  margin: "0 0 10px",
};

const codeBoxStyle = {
  backgroundColor: "rgba(255,255,255,0.10)",
  border: "1px solid rgba(255,255,255,0.20)",
  borderRadius: "3px",
  padding: "14px 24px",
  margin: "0 auto 20px",
  display: "inline-block" as const,
};

const codeValue = {
  fontSize: "24px",
  fontWeight: "600",
  color: "#ffffff",
  letterSpacing: "0.22em",
  fontFamily: "'Courier New', Courier, monospace",
  margin: 0,
};

const expiryText = {
  fontSize: "12px",
  color: "rgba(255,255,255,0.45)",
  margin: "0",
  letterSpacing: "0.02em",
};

const hrLight = {
  borderColor: "#eeece8",
  margin: "28px 0 20px",
};

const instructions = {
  fontSize: "12px",
  lineHeight: "19px",
  color: "#999997",
  letterSpacing: "0.01em",
  margin: 0,
};
