import { Body, Container, Head, Html, Preview, Section, Text } from "@react-email/components";

interface SubscriptionRebookEmailProps {
  firstName: string;
  shopName: string;
  petName?: string | null;
  intervalWeeks: number;
  bookingUrl: string;
  unsubscribeUrl?: string | null;
}

export function SubscriptionRebookEmail({
  firstName, shopName, petName, intervalWeeks, bookingUrl, unsubscribeUrl,
}: SubscriptionRebookEmailProps) {
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";
  const petLabel = petName ?? "votre compagnon";

  return (
    <Html>
      <Head />
      <Preview>🐾 C&apos;est l&apos;heure du prochain RDV de {petLabel} — prenez votre créneau</Preview>
      <Body style={{ background: "#F8F9FA", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", margin: 0, padding: "40px 20px" }}>
        <Container style={{ maxWidth: "560px", margin: "0 auto", background: "#FFFFFF", borderRadius: "24px", border: "1px solid #E5E5EA", overflow: "hidden" }}>

          <Section style={{ background: "#5865F2", padding: "28px 40px" }}>
            <Text style={{ color: "#FFFFFF", fontSize: "22px", fontWeight: "800", margin: "0 0 4px", letterSpacing: "-0.02em" }}>
              🐾 Réservez le prochain RDV
            </Text>
            <Text style={{ color: "rgba(255,255,255,0.65)", fontSize: "14px", margin: 0 }}>
              {shopName}
            </Text>
          </Section>

          <Section style={{ padding: "36px 40px" }}>
            <Text style={{ fontSize: "20px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 16px", letterSpacing: "-0.01em" }}>
              {greeting}
            </Text>

            <Text style={{ fontSize: "15px", color: "#48484A", lineHeight: "24px", margin: "0 0 20px" }}>
              La séance de {petLabel} est terminée — bravo !
              Votre abonnement vous permet de revenir toutes les <strong>{intervalWeeks} semaines</strong>.
              C&apos;est le bon moment pour réserver votre prochain créneau.
            </Text>

            <a
              href={bookingUrl}
              style={{
                display: "inline-block",
                background: "#5865F2",
                color: "#FFFFFF",
                fontSize: "15px",
                fontWeight: "700",
                textDecoration: "none",
                borderRadius: "14px",
                padding: "14px 28px",
              }}
            >
              📅 Prendre mon prochain RDV
            </a>

            <Text style={{ fontSize: "12px", color: "#AEAEB2", margin: "16px 0 0", lineHeight: "18px" }}>
              Pensez à réserver dans les {intervalWeeks} semaines pour maintenir le rythme idéal pour {petLabel}.
            </Text>
          </Section>

          <Section style={{ padding: "20px 40px", borderTop: "1px solid #F2F2F7" }}>
            <Text style={{ fontSize: "11px", color: "#AEAEB2", margin: 0, lineHeight: "18px" }}>
              {shopName} — rappel automatique abonnement toilettage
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
