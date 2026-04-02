import { Body, Container, Head, Html, Preview, Section, Text, Link } from "@react-email/components";

interface GroomingReengagementEmailProps {
  firstName: string;
  shopName: string;
  petName?: string | null;
  daysSinceLast: number;
  bookingUrl?: string | null;
  unsubscribeUrl?: string | null;
}

export function GroomingReengagementEmail({
  firstName, shopName, petName, daysSinceLast, bookingUrl, unsubscribeUrl,
}: GroomingReengagementEmailProps) {
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";
  const subjectPet = petName ? petName : "votre compagnon";
  const daysLabel = daysSinceLast >= 45 ? "plus de 6 semaines" : "environ un mois";

  return (
    <Html>
      <Head />
      <Preview>🐾 {subjectPet} est peut-être prêt(e) pour un nouveau toilettage !</Preview>
      <Body style={{ background: "#F8F9FA", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", margin: 0, padding: "40px 20px" }}>
        <Container style={{ maxWidth: "560px", margin: "0 auto", background: "#FFFFFF", borderRadius: "24px", border: "1px solid #E5E5EA", overflow: "hidden" }}>

          <Section style={{ background: "#22C55E", padding: "28px 40px" }}>
            <Text style={{ color: "#FFFFFF", fontSize: "22px", fontWeight: "800", margin: "0 0 4px", letterSpacing: "-0.02em" }}>
              🐾 Il est temps de revenir !
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.75)", fontSize: "14px", margin: 0 }}>
              {shopName}
            </Text>
          </Section>

          <Section style={{ padding: "36px 40px" }}>
            <Text style={{ fontSize: "20px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 16px", letterSpacing: "-0.01em" }}>
              {greeting}
            </Text>

            <Text style={{ fontSize: "15px", color: "#48484A", lineHeight: "24px", margin: "0 0 8px" }}>
              Cela fait {daysLabel} que {petName ? <strong>{petName}</strong> : "votre compagnon"} n'est pas passé(e) chez nous.
            </Text>
            <Text style={{ fontSize: "15px", color: "#48484A", lineHeight: "24px", margin: "0 0 32px" }}>
              Un toilettage régulier maintient le poil en bonne santé et rend les séances plus agréables pour {subjectPet}. On vous accueille avec plaisir !
            </Text>

            {bookingUrl && (
              <Link
                href={bookingUrl}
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
                🗓 Prendre rendez-vous
              </Link>
            )}
            {!bookingUrl && (
              <Text style={{ fontSize: "15px", color: "#48484A", lineHeight: "24px", margin: 0 }}>
                Contactez-nous pour fixer un rendez-vous au plus vite.
              </Text>
            )}
          </Section>

          <Section style={{ padding: "20px 40px", borderTop: "1px solid #F2F2F7" }}>
            <Text style={{ fontSize: "11px", color: "#AEAEB2", margin: 0, lineHeight: "18px" }}>
              Vous recevez cet email car vous êtes client(e) de {shopName}.
            </Text>
            {unsubscribeUrl && (
              <Text style={{ fontSize: "10px", color: "#C7C7CC", margin: "8px 0 0", lineHeight: "16px" }}>
                <a href={unsubscribeUrl} style={{ color: "#C7C7CC", textDecoration: "underline" }}>
                  Ne plus recevoir de communications
                </a>
              </Text>
            )}
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
