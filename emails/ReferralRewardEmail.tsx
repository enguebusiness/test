import { Body, Container, Head, Html, Preview, Section, Text } from "@react-email/components";

interface ReferralRewardEmailProps {
  firstName: string;
  shopName: string;
  rewardDescription: string;
  referredFirstName: string;
}

export function ReferralRewardEmail({
  firstName, shopName, rewardDescription, referredFirstName,
}: ReferralRewardEmailProps) {
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";

  return (
    <Html>
      <Head />
      <Preview>🎉 Votre parrainage a fonctionné — votre récompense est disponible chez {shopName} !</Preview>
      <Body style={{ background: "#F8F9FA", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", margin: 0, padding: "40px 20px" }}>
        <Container style={{ maxWidth: "560px", margin: "0 auto", background: "#FFFFFF", borderRadius: "24px", border: "1px solid #E5E5EA", overflow: "hidden" }}>

          <Section style={{ background: "#5865F2", padding: "28px 40px" }}>
            <Text style={{ color: "#FFFFFF", fontSize: "22px", fontWeight: "800", margin: "0 0 4px", letterSpacing: "-0.02em" }}>
              🎉 Parrainage réussi !
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.65)", fontSize: "14px", margin: 0 }}>
              {shopName}
            </Text>
          </Section>

          <Section style={{ padding: "36px 40px" }}>
            <Text style={{ fontSize: "18px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 16px", letterSpacing: "-0.01em" }}>
              {greeting}
            </Text>

            <Text style={{ fontSize: "15px", lineHeight: "26px", color: "#48484A", margin: "0 0 24px" }}>
              <strong>{referredFirstName}</strong> a complété sa première séance chez <strong>{shopName}</strong> grâce à votre recommandation.
              Votre récompense est maintenant disponible !
            </Text>

            <div style={{ background: "#FFF9E6", border: "1.5px solid #FDE68A", borderRadius: "16px", padding: "24px", textAlign: "center", marginBottom: "28px" }}>
              <Text style={{ fontSize: "13px", fontWeight: "600", color: "#B07A20", margin: "0 0 8px", textTransform: "uppercase", letterSpacing: "0.08em" }}>
                Votre cadeau
              </Text>
              <Text style={{ fontSize: "24px", fontWeight: "900", color: "#92610A", margin: "0 0 8px" }}>
                🎁 {rewardDescription}
              </Text>
              <Text style={{ fontSize: "12px", color: "#B07A20", margin: 0 }}>
                À présenter lors de votre prochaine visite chez {shopName}
              </Text>
            </div>

            <Text style={{ fontSize: "14px", lineHeight: "24px", color: "#8E8E93", margin: 0, textAlign: "center" }}>
              Merci pour votre confiance — vous êtes formidable ! 💜
            </Text>
          </Section>

          <div style={{ height: "1px", background: "#F2F2F7" }} />
          <Section style={{ padding: "20px 40px 28px" }}>
            <Text style={{ fontSize: "11px", color: "#AEAEB2", lineHeight: "1.7", margin: 0 }}>
              Vous recevez cet email car vous avez parrainé une cliente chez {shopName}.
            </Text>
          </Section>

        </Container>
      </Body>
    </Html>
  );
}
