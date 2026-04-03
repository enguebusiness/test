import { Body, Column, Container, Head, Html, Img, Link, Preview, Row, Section, Text } from "@react-email/components";
import { absoluteUrl } from "./utils";

interface PetBirthdayEmailProps {
  firstName: string;
  shopName: string;
  petName: string;
  petAge?: number | null;
  customSubject?: string | null;
  customMessage?: string | null;
  rebookingPhone?: string | null;
  unsubscribeUrl?: string | null;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
  headerBannerUrl?: string | null;
}

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export function PetBirthdayEmail({
  firstName,
  shopName,
  petName,
  petAge,
  customMessage,
  rebookingPhone,
  unsubscribeUrl,
  headerBgColor,
  headerLogoUrl,
  headerBannerUrl,
}: PetBirthdayEmailProps) {
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";
  const accent = headerBgColor || "#EC4899";
  const banner = absoluteUrl(headerBannerUrl);
  const logo   = absoluteUrl(headerLogoUrl);

  const bodyText = customMessage
    ? customMessage
        .replace(/\{firstName\}/g, firstName ?? "")
        .replace(/\{petName\}/g, petName)
        .replace(/\{shopName\}/g, shopName)
        .replace(/\{petAge\}/g, petAge != null ? String(petAge) : "")
    : `Aujourd'hui c'est l'anniversaire de ${petName} !${petAge ? ` Il (elle) fête ses ${petAge} ans.` : ""} Toute l'équipe lui souhaite une belle journée. Un petit cadeau l'attend à sa prochaine séance chez ${shopName}.`;

  return (
    <Html lang="fr" dir="ltr">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>🎂 Joyeux anniversaire {petName} !</Preview>
      <Body style={{ background: "#F2F2F7", fontFamily: FONT, margin: 0, padding: "32px 16px" }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto" }}>
          <Section style={{ backgroundColor: "#FFFFFF", borderRadius: "20px", border: "1px solid #E5E5EA", overflow: "hidden" }}>

            {/* ── HEADER avec branding ── */}
            {banner ? (
              <>
                <Row style={{ margin: 0 }}>
                  <Column style={{ padding: 0, lineHeight: 0 }}>
                    <Img src={banner!} alt={shopName} width="600" style={{ display: "block", width: "100%", height: "auto" }} />
                  </Column>
                </Row>
                <Row style={{ backgroundColor: accent }}>
                  <Column style={{ padding: "13px 32px" }}>
                    <Text style={{ color: "#FFFFFF", fontSize: "15px", fontWeight: "700", margin: 0 }}>
                      🎂 Joyeux anniversaire {petName} !
                    </Text>
                  </Column>
                </Row>
              </>
            ) : (
              <Row style={{ backgroundColor: accent }}>
                <Column style={{ padding: logo ? "24px 32px 20px" : "28px 40px" }}>
                  {logo && (
                    <Img src={logo} alt={shopName} width="160" style={{ display: "block", maxHeight: "48px", objectFit: "contain", marginBottom: "14px" }} />
                  )}
                  <Text style={{ color: "#FFFFFF", fontSize: "22px", fontWeight: "800", margin: "0 0 4px", letterSpacing: "-0.02em" }}>
                    🎂 Joyeux anniversaire {petName} !
                  </Text>
                  <Text style={{ color: "rgba(255,255,255,0.8)", fontSize: "14px", margin: 0 }}>
                    {shopName}
                  </Text>
                </Column>
              </Row>
            )}

            <Section style={{ padding: "28px 32px" }}>
              <Text style={{ fontSize: "17px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 10px" }}>
                {greeting}
              </Text>
              <Text style={{ fontSize: "15px", color: "#48484A", lineHeight: "24px", margin: "0 0 24px" }}>
                {bodyText}
              </Text>
              {rebookingPhone && (
                <Link
                  href={`tel:${rebookingPhone.replace(/\s/g, "")}`}
                  style={{ display: "block", textAlign: "center", backgroundColor: accent, color: "#FFFFFF", padding: "15px 24px", borderRadius: "12px", fontWeight: "700", fontSize: "15px", textDecoration: "none" }}
                >
                  📞 Réserver une séance cadeau
                </Link>
              )}
            </Section>

            <Section style={{ padding: "16px 32px 22px", borderTop: "1px solid #F2F2F7" }}>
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

          </Section>
        </Container>
      </Body>
    </Html>
  );
}
