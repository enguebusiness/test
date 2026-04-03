import { Body, Column, Container, Head, Html, Img, Link, Preview, Row, Section, Text } from "@react-email/components";
import { absoluteUrl } from "./utils";

interface GroomingReengagementEmailProps {
  firstName: string;
  shopName: string;
  petName?: string | null;
  daysSinceLast: number;
  bookingUrl?: string | null;
  rebookingPhone?: string | null;
  unsubscribeUrl?: string | null;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
  headerBannerUrl?: string | null;
}

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export function GroomingReengagementEmail({
  firstName, shopName, petName, daysSinceLast, bookingUrl, rebookingPhone, unsubscribeUrl,
  headerBgColor, headerLogoUrl, headerBannerUrl,
}: GroomingReengagementEmailProps) {
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";
  const subjectPet = petName ?? "votre compagnon";
  const daysLabel = daysSinceLast >= 45 ? "plus de 6 semaines" : "environ un mois";
  const accent = headerBgColor || "#22C55E";
  const banner = absoluteUrl(headerBannerUrl);
  const logo   = absoluteUrl(headerLogoUrl);

  return (
    <Html lang="fr" dir="ltr">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>🐾 {subjectPet} est peut-être prêt(e) pour un nouveau toilettage !</Preview>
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
                      🐾 Il est temps de revenir !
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
                    🐾 Il est temps de revenir !
                  </Text>
                  <Text style={{ color: "rgba(255,255,255,0.75)", fontSize: "14px", margin: 0 }}>
                    {shopName}
                  </Text>
                </Column>
              </Row>
            )}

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

              {rebookingPhone ? (
                <Link
                  href={`tel:${rebookingPhone.replace(/\s/g, "")}`}
                  style={{ display: "inline-block", backgroundColor: accent, color: "#FFFFFF", padding: "16px 36px", borderRadius: "14px", fontWeight: "800", fontSize: "16px", textDecoration: "none" }}
                >
                  📞 Appelez-nous — {rebookingPhone}
                </Link>
              ) : bookingUrl ? (
                <Link
                  href={bookingUrl}
                  style={{ display: "inline-block", backgroundColor: accent, color: "#FFFFFF", padding: "16px 36px", borderRadius: "14px", fontWeight: "800", fontSize: "16px", textDecoration: "none" }}
                >
                  🗓 Prendre rendez-vous
                </Link>
              ) : (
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
          </Section>
        </Container>
      </Body>
    </Html>
  );
}
