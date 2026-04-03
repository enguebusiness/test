import { Body, Column, Container, Head, Html, Img, Link, Preview, Row, Section, Text } from "@react-email/components";
import { absoluteUrl } from "./utils";

interface ConsumableReminderEmailProps {
  firstName: string;
  shopName: string;
  petName?: string | null;
  recommendedProducts?: Array<{ name: string; photoUrl?: string | null }>;
  customMessage?: string | null;
  unsubscribeUrl?: string | null;
  rebookingPhone?: string | null;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
  headerBannerUrl?: string | null;
}

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export function ConsumableReminderEmail({
  firstName,
  shopName,
  petName,
  recommendedProducts = [],
  customMessage,
  unsubscribeUrl,
  rebookingPhone,
  headerBgColor,
  headerLogoUrl,
  headerBannerUrl,
}: ConsumableReminderEmailProps) {
  const greeting = firstName ? `Bonjour ${firstName},` : "Bonjour,";
  const petLabel = petName ?? "votre compagnon";
  const accent = headerBgColor || "#22C55E";
  const banner = absoluteUrl(headerBannerUrl);
  const logo   = absoluteUrl(headerLogoUrl);

  const bodyText = customMessage
    ? customMessage
        .replace(/\{firstName\}/g, firstName ?? "")
        .replace(/\{petName\}/g, petName ?? "votre compagnon")
        .replace(/\{shopName\}/g, shopName)
        .replace(/\{recommendations\}/g, recommendedProducts.map((p) => p.name).join(", "))
    : `Il est peut-être temps de renouveler les produits recommandés lors de la dernière séance de ${petLabel} chez ${shopName}.`;

  return (
    <Html lang="fr" dir="ltr">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>🛍 Pensez à renouveler les produits de {petLabel}</Preview>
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
                      🛍 Un petit rappel pour {petLabel}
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
                    🛍 Un petit rappel pour {petLabel}
                  </Text>
                  <Text style={{ color: "rgba(255,255,255,0.75)", fontSize: "14px", margin: 0 }}>
                    {shopName}
                  </Text>
                </Column>
              </Row>
            )}

            {/* Body */}
            <Section style={{ padding: "36px 40px 24px" }}>
              <Text style={{ fontSize: "20px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 16px", letterSpacing: "-0.01em" }}>
                {greeting}
              </Text>
              <Text style={{ fontSize: "15px", color: "#48484A", lineHeight: "24px", margin: "0 0 24px" }}>
                {bodyText}
              </Text>
            </Section>

            {/* Produits */}
            {recommendedProducts.length > 0 && (
              <Section style={{ padding: "0 40px 32px" }}>
                <Text style={{ fontSize: "13px", fontWeight: "700", color: "#8E8E93", textTransform: "uppercase", letterSpacing: "0.08em", margin: "0 0 14px" }}>
                  Vos produits à renouveler
                </Text>
                {recommendedProducts.map((product, i) => (
                  <Section key={i} style={{ backgroundColor: "#F9F9FB", borderRadius: "12px", border: "1px solid #E5E5EA", marginBottom: "8px" }}>
                    <Row>
                      {absoluteUrl(product.photoUrl) && (
                        <Column style={{ width: "56px", paddingLeft: "12px", verticalAlign: "middle" }}>
                          <Img src={absoluteUrl(product.photoUrl)!} alt={product.name} width="40" height="40" style={{ display: "block", borderRadius: "8px", objectFit: "cover" }} />
                        </Column>
                      )}
                      <Column style={{ padding: "12px 16px", verticalAlign: "middle" }}>
                        <Text style={{ fontSize: "14px", fontWeight: "600", color: "#1C1C1E", margin: 0 }}>
                          {product.name}
                        </Text>
                      </Column>
                    </Row>
                  </Section>
                ))}
                <Text style={{ fontSize: "13px", color: "#8E8E93", lineHeight: "20px", margin: "12px 0 0" }}>
                  Retrouvez ces produits directement en boutique chez {shopName}.
                </Text>
              </Section>
            )}

            {/* CTA phone */}
            {rebookingPhone && (
              <Section style={{ padding: "0 40px 24px" }}>
                <Link
                  href={`tel:${rebookingPhone.replace(/\s/g, "")}`}
                  style={{ display: "block", textAlign: "center", backgroundColor: accent, color: "#FFFFFF", borderRadius: "12px", padding: "14px 24px", fontSize: "15px", fontWeight: "700", textDecoration: "none" }}
                >
                  📞 Appelez-nous — {rebookingPhone}
                </Link>
              </Section>
            )}

            {/* Footer */}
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
