import {
  Body, Column, Container, Head, Html,
  Img, Preview, Row, Section, Text,
} from "@react-email/components";
import { absoluteUrl } from "./utils";

interface AppointmentReminderEmailProps {
  firstName: string;
  shopName: string;
  petName?: string | null;
  service?: string | null;
  dateLabel: string;
  timeLabel: string;
  shopAddress?: string | null;
  rebookingPhone?: string | null;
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

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export function AppointmentReminderEmail({
  firstName, shopName, petName, service, dateLabel, timeLabel, shopAddress,
  rebookingPhone, unsubscribeUrl, headerBgColor, headerLogoUrl, headerBannerUrl,
}: AppointmentReminderEmailProps) {
  const serviceLabel = service ? (SERVICES[service] ?? service) : null;
  const greeting     = firstName ? `Bonjour ${firstName},` : "Bonjour,";
  const accent       = headerBgColor || "#5865F2";
  const banner       = absoluteUrl(headerBannerUrl);
  const logo         = absoluteUrl(headerLogoUrl);
  const petLine      = serviceLabel && petName ? `${serviceLabel} pour ${petName}`
                     : serviceLabel            ? serviceLabel
                     : petName                 ? `Pour ${petName}`
                     : null;

  return (
    <Html lang="fr" dir="ltr">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>🔔 Rappel : votre RDV demain à {timeLabel} chez {shopName}</Preview>

      <Body style={{ backgroundColor: "#F2F2F7", fontFamily: FONT, margin: 0, padding: "32px 16px" }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto" }}>

          {/* ── Card ─────────────────────────────────────────── */}
          <Section style={{ backgroundColor: "#FFFFFF", borderRadius: "20px", border: "1px solid #E5E5EA", overflow: "hidden" }}>

            {/* ── Header ── */}
            {banner ? (
              <>
                <Row style={{ margin: 0 }}>
                  <Column style={{ padding: 0, lineHeight: 0 }}>
                    <Img
                      src={banner!}
                      alt={shopName}
                      width="600"
                      style={{ display: "block", width: "100%", height: "auto", borderRadius: 0 }}
                    />
                  </Column>
                </Row>
                <Row style={{ backgroundColor: accent }}>
                  <Column style={{ padding: "13px 32px" }}>
                    <Text style={{ color: "#FFFFFF", fontSize: "15px", fontWeight: "700", margin: 0, letterSpacing: "-0.01em" }}>
                      🔔 Rappel rendez-vous
                    </Text>
                  </Column>
                </Row>
              </>
            ) : (
              <Row style={{ backgroundColor: accent }}>
                <Column style={{ padding: logo ? "24px 32px 20px" : "28px 32px" }}>
                  {logo && (
                    <Img
                      src={logo}
                      alt={shopName}
                      width="160"
                      style={{ display: "block", maxHeight: "48px", objectFit: "contain", marginBottom: "14px" }}
                    />
                  )}
                  <Text style={{ color: "#FFFFFF", fontSize: "22px", fontWeight: "800", margin: "0 0 3px", letterSpacing: "-0.02em" }}>
                    🔔 Rappel rendez-vous
                  </Text>
                  {!logo && (
                    <Text style={{ color: "rgba(255,255,255,0.70)", fontSize: "13px", margin: 0 }}>
                      {shopName}
                    </Text>
                  )}
                </Column>
              </Row>
            )}

            {/* ── Body ── */}
            <Row>
              <Column style={{ padding: "32px 32px 0" }}>
                <Text style={{ fontSize: "17px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 8px" }}>
                  {greeting}
                </Text>
                <Text style={{ fontSize: "14px", color: "#48484A", lineHeight: "22px", margin: "0 0 16px" }}>
                  Petit rappel : vous avez un rendez-vous <strong>demain</strong>{shopName ? ` chez ${shopName}` : ""}.
                </Text>
              </Column>
            </Row>

            {/* Info card */}
            <Row>
              <Column style={{ padding: "0 32px" }}>
                <Section style={{ backgroundColor: "#F8F9FA", borderRadius: "14px", border: "1px solid #E5E5EA" }}>
                  <Row>
                    <Column style={{ padding: "20px 24px" }}>
                      <Text style={{ fontSize: "12px", fontWeight: "600", color: "#8E8E93", margin: "0 0 8px" }}>
                        Votre rendez-vous
                      </Text>
                      <Text style={{ fontSize: "20px", fontWeight: "800", color: "#1C1C1E", margin: "0 0 8px", letterSpacing: "-0.02em" }}>
                        {dateLabel} à {timeLabel}
                      </Text>
                      {petLine && (
                        <Text style={{ fontSize: "14px", color: "#3C3C43", margin: "0 0 4px" }}>
                          🐾 {petLine}
                        </Text>
                      )}
                      {shopAddress && (
                        <Text style={{ fontSize: "13px", color: "#8E8E93", margin: "6px 0 0" }}>
                          📍 {shopAddress}
                        </Text>
                      )}
                    </Column>
                  </Row>
                </Section>
              </Column>
            </Row>

            {/* CTA / Note */}
            <Row>
              <Column style={{ padding: "24px 32px 8px" }}>
                {rebookingPhone ? (
                  <Text style={{ fontSize: "13px", color: "#48484A", lineHeight: "20px", margin: 0 }}>
                    En cas d'empêchement, prévenez-nous au <a href={`tel:${rebookingPhone.replace(/\s/g, "")}`} style={{ color: accent, fontWeight: "600", textDecoration: "none" }}>{rebookingPhone}</a>.
                  </Text>
                ) : (
                  <Text style={{ fontSize: "13px", color: "#8E8E93", lineHeight: "20px", margin: 0 }}>
                    En cas d'empêchement, prévenez le salon dès que possible.
                  </Text>
                )}
              </Column>
            </Row>

            {/* Footer */}
            <Row style={{ borderTop: "1px solid #F2F2F7", marginTop: "28px" }}>
              <Column style={{ padding: "16px 32px 22px" }}>
                <Text style={{ fontSize: "11px", color: "#AEAEB2", margin: "0 0 6px", lineHeight: "17px" }}>
                  {shopName} · rappel automatique de rendez-vous
                </Text>
                {unsubscribeUrl && (
                  <Text style={{ fontSize: "10px", color: "#C7C7CC", margin: 0, lineHeight: "15px" }}>
                    <a href={unsubscribeUrl} style={{ color: "#C7C7CC", textDecoration: "underline" }}>
                      Se désinscrire des communications
                    </a>
                  </Text>
                )}
              </Column>
            </Row>

          </Section>
        </Container>
      </Body>
    </Html>
  );
}
