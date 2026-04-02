import { Body, Container, Head, Html, Preview, Section, Text } from "@react-email/components";

interface PetBirthdayEmailProps {
  firstName: string;
  shopName: string;
  petName: string;
  petAge?: number | null;
  customSubject?: string | null;
  customMessage?: string | null;
  unsubscribeUrl?: string | null;
}

export function PetBirthdayEmail({
  firstName,
  shopName,
  petName,
  petAge,
  customMessage,
  unsubscribeUrl,
}: PetBirthdayEmailProps) {
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";

  const bodyText = customMessage
    ? customMessage
        .replace(/\{firstName\}/g, firstName ?? "")
        .replace(/\{petName\}/g, petName)
        .replace(/\{shopName\}/g, shopName)
        .replace(/\{petAge\}/g, petAge != null ? String(petAge) : "")
    : `Aujourd'hui c'est l'anniversaire de ${petName} !${petAge ? ` Il (elle) fête ses ${petAge} ans.` : ""} Toute l'équipe lui souhaite une belle journée. Un petit cadeau l'attend à sa prochaine séance chez ${shopName}.`;

  return (
    <Html>
      <Head />
      <Preview>🎂 Joyeux anniversaire {petName} !</Preview>
      <Body style={{ background: "#F8F9FA", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", margin: 0, padding: "40px 20px" }}>
        <Container style={{ maxWidth: "560px", margin: "0 auto", background: "#FFFFFF", borderRadius: "24px", border: "1px solid #E5E5EA", overflow: "hidden" }}>

          <Section style={{ background: "linear-gradient(135deg, #EC4899 0%, #F59E0B 100%)", padding: "28px 40px" }}>
            <Text style={{ color: "#FFFFFF", fontSize: "22px", fontWeight: "800", margin: "0 0 4px", letterSpacing: "-0.02em" }}>
              🎂 Joyeux anniversaire {petName} !
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: "14px", margin: 0 }}>
              {shopName}
            </Text>
          </Section>

          <Section style={{ padding: "36px 40px 32px" }}>
            <Text style={{ fontSize: "20px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 16px", letterSpacing: "-0.01em" }}>
              {greeting}
            </Text>
            <Text style={{ fontSize: "15px", color: "#48484A", lineHeight: "26px", margin: 0 }}>
              {bodyText}
            </Text>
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
