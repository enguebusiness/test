import { Body, Container, Head, Html, Preview, Section, Text } from "@react-email/components";

interface ReferralInviteEmailProps {
  firstName: string;
  shopName: string;
  referralUrl: string;
  rewardDescription: string;
}

export function ReferralInviteEmail({
  firstName, shopName, referralUrl, rewardDescription,
}: ReferralInviteEmailProps) {
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";

  return (
    <Html>
      <Head />
      <Preview>🎁 Parrainez vos amis et gagnez {rewardDescription} chez {shopName}</Preview>
      <Body style={{ background: "#F8F9FA", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", margin: 0, padding: "40px 20px" }}>
        <Container style={{ maxWidth: "560px", margin: "0 auto", background: "#FFFFFF", borderRadius: "24px", border: "1px solid #E5E5EA", overflow: "hidden" }}>

          <Section style={{ background: "#5865F2", padding: "28px 40px" }}>
            <Text style={{ color: "#FFFFFF", fontSize: "22px", fontWeight: "800", margin: "0 0 4px", letterSpacing: "-0.02em" }}>
              🎁 Programme de parrainage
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
              En tant que cliente fidèle de <strong>{shopName}</strong>, vous bénéficiez d'un lien de parrainage exclusif.
              Partagez-le avec vos amies — et dès que l'une d'elles vient pour sa première séance, vous gagnez :
            </Text>

            <div style={{ background: "#FFF9E6", border: "1.5px solid #FDE68A", borderRadius: "16px", padding: "20px 24px", textAlign: "center", marginBottom: "28px" }}>
              <Text style={{ fontSize: "20px", fontWeight: "900", color: "#92610A", margin: "0 0 4px" }}>
                🎁 {rewardDescription}
              </Text>
              <Text style={{ fontSize: "12px", color: "#B07A20", margin: 0 }}>
                Offert par {shopName} — à présenter lors de votre prochaine visite
              </Text>
            </div>

            <Text style={{ fontSize: "13px", fontWeight: "600", color: "#8E8E93", margin: "0 0 8px", textTransform: "uppercase", letterSpacing: "0.08em" }}>
              Votre lien personnel
            </Text>

            <div style={{ background: "#F2F2F7", borderRadius: "12px", padding: "14px 18px", marginBottom: "28px", wordBreak: "break-all" }}>
              <Text style={{ fontSize: "13px", color: "#5865F2", fontWeight: "600", margin: 0 }}>
                {referralUrl}
              </Text>
            </div>

            <div style={{ textAlign: "center" }}>
              <a
                href={referralUrl}
                style={{
                  display: "inline-block",
                  background: "#5865F2",
                  color: "#FFFFFF",
                  fontSize: "15px",
                  fontWeight: "700",
                  textDecoration: "none",
                  borderRadius: "14px",
                  padding: "14px 32px",
                }}
              >
                Partager mon lien →
              </a>
            </div>
          </Section>

          <div style={{ height: "1px", background: "#F2F2F7" }} />
          <Section style={{ padding: "20px 40px 28px" }}>
            <Text style={{ fontSize: "11px", color: "#AEAEB2", lineHeight: "1.7", margin: 0 }}>
              Vous recevez cet email car vous êtes cliente de {shopName}.
              La récompense est attribuée lorsque la personne parrainée complète sa première séance.
            </Text>
          </Section>

        </Container>
      </Body>
    </Html>
  );
}
