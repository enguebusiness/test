import {
  Body, Container, Head, Html, Preview,
  Section, Text, Link,
} from "@react-email/components";

interface WheelInviteEmailProps {
  firstName: string;
  shopName: string;
  spinUrl: string;
}

export function WheelInviteEmail({ firstName, shopName, spinUrl }: WheelInviteEmailProps) {
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";

  return (
    <Html>
      <Head />
      <Preview>🎡 {shopName} vous offre un tour de roue !</Preview>
      <Body style={{ background: "#F8F9FA", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", margin: 0, padding: "40px 20px" }}>
        <Container style={{ maxWidth: "560px", margin: "0 auto", background: "#FFFFFF", borderRadius: "24px", border: "1px solid #E5E5EA", overflow: "hidden" }}>

          {/* Header */}
          <Section style={{ background: "#5865F2", padding: "28px 40px" }}>
            <Text style={{ color: "#FFFFFF", fontSize: "22px", fontWeight: "800", margin: "0 0 4px", letterSpacing: "-0.02em" }}>
              🎡 Roue de la Fortune
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.65)", fontSize: "14px", margin: 0 }}>
              {shopName}
            </Text>
          </Section>

          {/* Body */}
          <Section style={{ padding: "36px 40px" }}>
            <Text style={{ fontSize: "20px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 16px", letterSpacing: "-0.01em" }}>
              {greeting}
            </Text>
            <Text style={{ fontSize: "15px", color: "#48484A", lineHeight: "24px", margin: "0 0 8px" }}>
              <strong>{shopName}</strong> vous offre un tour de roue exclusif en guise de remerciement.
            </Text>
            <Text style={{ fontSize: "15px", color: "#48484A", lineHeight: "24px", margin: "0 0 32px" }}>
              Tournez la roue et repartez avec une surprise — réservée rien que pour vous.
            </Text>

            <Link
              href={spinUrl}
              style={{
                display: "inline-block",
                background: "linear-gradient(90deg, #22C55E 0%, #16A34A 100%)",
                color: "#FFFFFF",
                padding: "16px 36px",
                borderRadius: "14px",
                fontWeight: "800",
                fontSize: "16px",
                textDecoration: "none",
                letterSpacing: "-0.01em",
              }}
            >
              🎡 Tourner ma roue
            </Link>

            <Text style={{ fontSize: "12px", color: "#AEAEB2", margin: "20px 0 0" }}>
              Un seul tour par client(e). Offre valable une fois, en boutique.{" "}
              Votre lot sera valable <strong>7 jours</strong> à partir du moment où vous tournez la roue.
            </Text>
          </Section>

          {/* Footer */}
          <Section style={{ padding: "20px 40px", borderTop: "1px solid #F2F2F7" }}>
            <Text style={{ fontSize: "11px", color: "#AEAEB2", margin: 0, lineHeight: "18px" }}>
              Vous recevez cet email car vous êtes inscrit(e) au programme de fidélité {shopName}.
            </Text>
          </Section>

        </Container>
      </Body>
    </Html>
  );
}
