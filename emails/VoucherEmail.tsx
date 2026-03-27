import { Section, Text, Row, Column } from "@react-email/components";
import { TransactionalBase } from "./TransactionalBase";

interface VoucherEmailProps {
  firstName: string;
  shopName: string;
  voucherCode: string;
  discountPct: number;
  expiresAt: string;
  unsubscribeToken: string;
  appUrl: string;
  rewardType?: "voucher_pct" | "gift";
  rewardLabel?: string | null;
  visitThreshold?: number;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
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
}: VoucherEmailProps) {
  const unsubscribeUrl = `${appUrl}/unsubscribe?token=${unsubscribeToken}`;
  const expiryDate = new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(expiresAt));

  const isGift = rewardType === "gift";
  const rewardDisplay = isGift
    ? (rewardLabel || "un cadeau surprise")
    : `-${discountPct}%`;
  const rewardTitle = isGift ? "CADEAU" : "REMISE";

  return (
    <TransactionalBase
      preview={`${firstName}, votre récompense chez ${shopName} est disponible`}
      shopName={shopName}
      unsubscribeUrl={unsubscribeUrl}
      headerBgColor={headerBgColor}
      headerLogoUrl={headerLogoUrl}
    >
      <Section style={content}>
        <Text style={greeting}>Félicitations, {firstName} !</Text>
        <Text style={paragraph}>
          Pour vous remercier de votre fidélité, nous vous offrons seulement pour vous :
        </Text>

        {/* Bon */}
        <Section style={voucherBox}>
          <Text style={discountLabel}>{rewardTitle}</Text>
          <Text style={discountValue}>{rewardDisplay}</Text>
          <Section style={codeBox}>
            <Text style={codeLabel}>CODE</Text>
            <Text style={codeValue}>{voucherCode}</Text>
          </Section>
          <Text style={expiryText}>Valable jusqu'au {expiryDate}</Text>
        </Section>

        <Text style={instructions}>
          Présentez ce code en boutique lors de votre prochain achat. Ce bon est
          à usage unique et ne peut pas être combiné avec d'autres offres.
        </Text>
      </Section>
    </TransactionalBase>
  );
}

export default VoucherEmail;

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
  margin: "0 0 32px",
};

const voucherBox = {
  backgroundColor: "#1a1a2e",
  borderRadius: "4px",
  padding: "32px",
  textAlign: "center" as const,
  margin: "0 0 24px",
};

const discountLabel = {
  fontSize: "11px",
  fontWeight: "700",
  color: "#e8c547",
  letterSpacing: "0.1em",
  textTransform: "uppercase" as const,
  margin: "0 0 8px",
};

const discountValue = {
  fontSize: "56px",
  fontWeight: "800",
  color: "#ffffff",
  margin: "0 0 24px",
  lineHeight: "1",
};

const codeBox = {
  backgroundColor: "rgba(255,255,255,0.08)",
  borderRadius: "3px",
  padding: "16px",
  margin: "0 auto 16px",
  maxWidth: "240px",
};

const codeLabel = {
  fontSize: "10px",
  fontWeight: "700",
  color: "#e8c547",
  letterSpacing: "0.12em",
  textTransform: "uppercase" as const,
  margin: "0 0 6px",
};

const codeValue = {
  fontSize: "22px",
  fontWeight: "700",
  color: "#ffffff",
  letterSpacing: "0.2em",
  fontFamily: "monospace",
  margin: 0,
};

const expiryText = {
  fontSize: "13px",
  color: "rgba(255,255,255,0.6)",
  margin: 0,
};

const instructions = {
  fontSize: "13px",
  lineHeight: "20px",
  color: "#666666",
};
