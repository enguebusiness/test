import { Body, Container, Head, Html, Img, Preview, Section, Text } from "@react-email/components";

interface AppointmentReminderEmailProps {
  firstName: string;
  shopName: string;
  petName?: string | null;
  service?: string | null;
  dateLabel: string;
  timeLabel: string;
  shopAddress?: string | null;
  unsubscribeUrl?: string | null;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
  headerBannerUrl?: string | null;
}

const SERVICES: Record<string, string> = {
  toilettage_complet: "Toilettage complet",
  bain_coupe:         "Bain + Coupe",
  bain_seul:          "Bain seul",
  coupe_seule:        "Coupe seule",
  griffes:            "Coupe griffes",
  autre:              "Prestation",
};

export function AppointmentReminderEmail({
  firstName, shopName, petName, service, dateLabel, timeLabel, shopAddress, unsubscribeUrl,
  headerBgColor, headerLogoUrl, headerBannerUrl,
}: AppointmentReminderEmailProps) {
  const serviceLabel = service ? (SERVICES[service] ?? service) : null;
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";
  const accentBg = headerBgColor || "#FF9500";

  return (
    <Html>
      <Head />
      <Preview>🔔 Rappel : votre RDV chez {shopName} demain à {timeLabel}</Preview>
      <Body style={{ background: "#F8F9FA", fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", margin: 0, padding: "40px 20px" }}>
        <Container style={{ maxWidth: "560px", margin: "0 auto", background: "#FFFFFF", borderRadius: "24px", border: "1px solid #E5E5EA", overflow: "hidden" }}>

          {headerBannerUrl ? (
            <>
              <Section style={{ padding: 0, margin: 0 }}>
                <Img
                  src={headerBannerUrl}
                  alt={shopName}
                  width="560"
                  style={{ display: "block", width: "100%", maxWidth: "560px", height: "auto" }}
                />
              </Section>
              <Section style={{ background: accentBg, padding: "14px 40px" }}>
                <Text style={{ color: "#FFFFFF", fontSize: "16px", fontWeight: "800", margin: 0, letterSpacing: "-0.01em" }}>
                  🔔 Rappel rendez-vous
                </Text>
              </Section>
            </>
          ) : (
            <Section style={{ background: accentBg, padding: headerLogoUrl ? "24px 40px 20px" : "28px 40px", textAlign: "center" as const }}>
              {headerLogoUrl && (
                <Img
                  src={headerLogoUrl}
                  alt={shopName}
                  width="180"
                  height="60"
                  style={{ display: "block", margin: "0 auto 14px", maxHeight: "60px", maxWidth: "180px", objectFit: "contain" }}
                />
              )}
              <Text style={{ color: "#FFFFFF", fontSize: "22px", fontWeight: "800", margin: "0 0 4px", letterSpacing: "-0.02em", textAlign: "left" as const }}>
                🔔 Rappel rendez-vous
              </Text>
              {!headerLogoUrl && (
                <Text style={{ color: "rgba(255,255,255,0.75)", fontSize: "14px", margin: 0, textAlign: "left" as const }}>
                  {shopName}
                </Text>
              )}
            </Section>
          )}

          <Section style={{ padding: "36px 40px" }}>
            <Text style={{ fontSize: "20px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 20px", letterSpacing: "-0.01em" }}>
              {greeting}
            </Text>

            <Text style={{ fontSize: "15px", color: "#48484A", lineHeight: "24px", margin: "0 0 24px" }}>
              Petit rappel : vous avez un rendez-vous <strong>demain</strong> chez {shopName}.
            </Text>

            <div style={{ background: "#FFF8F0", borderRadius: "16px", padding: "20px 24px", marginBottom: "24px", border: "1px solid #FFE0A0" }}>
              <Text style={{ fontSize: "18px", fontWeight: "800", color: "#1C1C1E", margin: "0 0 8px", letterSpacing: "-0.02em" }}>
                {dateLabel} à {timeLabel}
              </Text>
              {serviceLabel && (
                <Text style={{ fontSize: "14px", color: "#48484A", margin: "0 0 4px" }}>
                  🐾 {serviceLabel}{petName ? ` pour ${petName}` : ""}
                </Text>
              )}
              {!serviceLabel && petName && (
                <Text style={{ fontSize: "14px", color: "#48484A", margin: "0 0 4px" }}>🐾 Pour {petName}</Text>
              )}
              {shopAddress && (
                <Text style={{ fontSize: "13px", color: "#8E8E93", margin: "4px 0 0" }}>📍 {shopAddress}</Text>
              )}
            </div>

            <Text style={{ fontSize: "13px", color: "#8E8E93", margin: 0 }}>
              En cas d'empêchement, prévenez le salon dès que possible.
            </Text>
          </Section>

          <Section style={{ padding: "20px 40px", borderTop: "1px solid #F2F2F7" }}>
            <Text style={{ fontSize: "11px", color: "#AEAEB2", margin: 0, lineHeight: "18px" }}>
              {shopName} — rappel automatique de rendez-vous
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
