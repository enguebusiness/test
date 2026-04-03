import {
  Body, Column, Container, Head, Html,
  Img, Preview, Row, Section, Text,
} from "@react-email/components";
import { absoluteUrl } from "./utils";

interface AppointmentConfirmEmailProps {
  firstName: string;
  shopName: string;
  petName?: string | null;
  service?: string | null;
  dateLabel: string;
  durationLabel: string;
  shopAddress?: string | null;
  modificationToken?: string;
  shopSlug?: string;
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

export function AppointmentConfirmEmail({
  firstName, shopName, petName, service, dateLabel, durationLabel, shopAddress,
  modificationToken, shopSlug, unsubscribeUrl, headerBgColor, headerLogoUrl, headerBannerUrl,
}: AppointmentConfirmEmailProps) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://app.hooklab.fr";
  const modifyUrl = (modificationToken && shopSlug)
    ? `${appUrl}/book/${shopSlug}/modify/${modificationToken}`
    : null;
  const serviceLabel = service ? (SERVICES[service] ?? service) : null;
  const greeting    = firstName ? `Bonjour ${firstName},` : "Bonjour,";
  const accent      = headerBgColor || "#5865F2";
  const banner      = absoluteUrl(headerBannerUrl);
  const logo        = absoluteUrl(headerLogoUrl);
  const petLine     = serviceLabel && petName ? `${serviceLabel} pour ${petName}`
                    : serviceLabel            ? serviceLabel
                    : petName                 ? `Pour ${petName}`
                    : null;

  return (
    <Html lang="fr" dir="ltr">
      <Head>
        {/* Force light mode — prevents dark-mode email client inversions */}
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>✅ RDV confirmé — {dateLabel} chez {shopName}</Preview>

      <Body style={{ backgroundColor: "#F2F2F7", fontFamily: FONT, margin: 0, padding: "32px 16px" }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto" }}>

          {/* ── Card ─────────────────────────────────────────── */}
          <Section style={{ backgroundColor: "#FFFFFF", borderRadius: "20px", border: "1px solid #E5E5EA", overflow: "hidden" }}>

            {/* ── Header ── */}
            {banner ? (
              <>
                {/* Full-width banner */}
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
                {/* Accent strip below banner */}
                <Row style={{ backgroundColor: accent }}>
                  <Column style={{ padding: "13px 32px" }}>
                    <Text style={{ color: "#FFFFFF", fontSize: "15px", fontWeight: "700", margin: 0, letterSpacing: "-0.01em" }}>
                      ✅ Rendez-vous confirmé
                    </Text>
                  </Column>
                </Row>
              </>
            ) : (
              /* Colored header — logo or shop name */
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
                    ✅ Rendez-vous confirmé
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
                <Text style={{ fontSize: "19px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 20px", letterSpacing: "-0.01em" }}>
                  {greeting}
                </Text>
              </Column>
            </Row>

            {/* Info card */}
            <Row>
              <Column style={{ padding: "0 32px" }}>
                <Section style={{ backgroundColor: "#F8F9FA", borderRadius: "14px", border: "1px solid #E5E5EA" }}>
                  <Row>
                    <Column style={{ padding: "20px 24px" }}>
                      <Text style={{ fontSize: "11px", fontWeight: "700", color: "#AEAEB2", textTransform: "uppercase", letterSpacing: "0.10em", margin: "0 0 10px" }}>
                        Votre rendez-vous
                      </Text>
                      <Text style={{ fontSize: "21px", fontWeight: "800", color: "#1C1C1E", margin: "0 0 10px", letterSpacing: "-0.02em" }}>
                        {dateLabel}
                      </Text>
                      {petLine && (
                        <Text style={{ fontSize: "14px", color: "#3C3C43", margin: "0 0 4px" }}>
                          🐾 {petLine}
                        </Text>
                      )}
                      <Text style={{ fontSize: "13px", color: "#8E8E93", margin: "4px 0 0" }}>
                        ⏱ Durée estimée : {durationLabel}
                      </Text>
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

            {/* CTA */}
            <Row>
              <Column style={{ padding: "24px 32px 8px" }}>
                {modifyUrl ? (
                  <>
                    <a
                      href={modifyUrl}
                      style={{
                        display: "block",
                        textAlign: "center",
                        backgroundColor: accent,
                        color: "#FFFFFF",
                        fontSize: "15px",
                        fontWeight: "600",
                        textDecoration: "none",
                        borderRadius: "12px",
                        padding: "15px 24px",
                        letterSpacing: "-0.01em",
                      }}
                    >
                      ✏️ Modifier mon créneau
                    </a>
                    <Text style={{ fontSize: "11px", color: "#AEAEB2", margin: "8px 0 0", textAlign: "center" }}>
                      Modifiable jusqu'à 2h avant le rendez-vous.
                    </Text>
                  </>
                ) : (
                  <Text style={{ fontSize: "14px", color: "#48484A", lineHeight: "22px", margin: 0 }}>
                    Pour modifier ou annuler ce rendez-vous, contactez directement le salon.
                  </Text>
                )}
              </Column>
            </Row>

            {/* Footer */}
            <Row style={{ borderTop: "1px solid #F2F2F7", marginTop: "28px" }}>
              <Column style={{ padding: "16px 32px 22px" }}>
                <Text style={{ fontSize: "11px", color: "#AEAEB2", margin: "0 0 6px", lineHeight: "17px" }}>
                  {shopName} · confirmation automatique de rendez-vous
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
