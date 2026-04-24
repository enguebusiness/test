import {
  Body, Column, Container, Head, Html,
  Img, Link, Preview, Row, Section, Text,
} from "@react-email/components";
import { absoluteUrl } from "./utils";

interface PostSessionEmailProps {
  firstName: string;
  shopName: string;
  petName?: string | null;
  sessionPhotoUrl?: string | null;
  sessionPhotoBeforeUrl?: string | null;
  recommendedProducts?: Array<{ name: string; photoUrl?: string | null; description?: string | null }>;
  soldProducts?: Array<{ name: string; photoUrl?: string | null }>;
  customSubject?: string | null;
  customMessage?: string | null;
  referralUrl?: string | null;
  referralRewardDescription?: string | null;
  unsubscribeUrl?: string | null;
  pointsEarned?: number | null;
  pointsBalance?: number | null;
  loyaltyRewards?: Array<{ name: string; pointsCost: number }> | null;
  rebookingUrl?: string | null;
  rebookingPhone?: string | null;
  headerBgColor?: string | null;
  headerLogoUrl?: string | null;
  headerBannerUrl?: string | null;
}

const FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export function PostSessionEmail({
  firstName,
  shopName,
  petName,
  sessionPhotoUrl,
  sessionPhotoBeforeUrl,
  recommendedProducts = [],
  soldProducts = [],
  customMessage,
  unsubscribeUrl,
  pointsEarned,
  pointsBalance,
  loyaltyRewards,
  rebookingUrl,
  rebookingPhone,
  headerBgColor,
  headerLogoUrl,
  headerBannerUrl,
}: PostSessionEmailProps) {
  const petLabel  = petName ?? "votre compagnon";
  const accent    = headerBgColor || "#14532d";
  const balance   = typeof pointsBalance === "number" ? pointsBalance : 0;
  const rewards   = loyaltyRewards ?? [];
  const banner    = absoluteUrl(headerBannerUrl);
  const logo      = absoluteUrl(headerLogoUrl);
  const photoAfter  = absoluteUrl(sessionPhotoUrl);
  const photoBefore = absoluteUrl(sessionPhotoBeforeUrl);
  const hasBefore = !!photoBefore;
  const hasAfter  = !!photoAfter;
  const hasBoth   = hasBefore && hasAfter;

  // Loyalty: best unlocked reward
  const unlockedReward = rewards.find(r => balance >= r.pointsCost);
  const nextReward     = rewards.find(r => balance < r.pointsCost);

  // All products in one flat list: sold first (with check), then recommended
  const allProducts = [
    ...soldProducts.map(p => ({ ...p, sold: true, description: null as string | null })),
    ...recommendedProducts.map(p => ({ ...p, sold: false })),
  ];

  const bodyText = customMessage
    ? customMessage
        .replace(/\{firstName\}/g, firstName ?? "")
        .replace(/\{petName\}/g, petLabel)
        .replace(/\{shopName\}/g, shopName)
        .replace(/\{recommendations\}/g, recommendedProducts.map((p) => p.name).join(", "))
    : `Merci pour votre visite chez ${shopName} ! Nous espérons que ${petLabel} a apprécié sa séance.`;

  return (
    <Html lang="fr" dir="ltr">
      <Head>
        <meta name="color-scheme" content="light" />
        <meta name="supported-color-schemes" content="light" />
      </Head>
      <Preview>🐾 Compte-rendu de la séance de {petLabel} chez {shopName}</Preview>

      <Body style={{ backgroundColor: "#F2F2F7", fontFamily: FONT, margin: 0, padding: "32px 16px" }}>
        <Container style={{ maxWidth: "600px", margin: "0 auto" }}>
          <Section style={{ backgroundColor: "#FFFFFF", borderRadius: "20px", border: "1px solid #E5E5EA", overflow: "hidden" }}>

            {/* ── 1. HEADER (bannière ou couleur) ── */}
            {banner ? (
              <>
                <Row style={{ margin: 0 }}>
                  <Column style={{ padding: 0, lineHeight: 0 }}>
                    <Img src={banner!} alt={shopName} width="600" style={{ display: "block", width: "100%", height: "auto" }} />
                  </Column>
                </Row>
                <Row style={{ backgroundColor: accent }}>
                  <Column style={{ padding: "12px 32px" }}>
                    <Text style={{ color: "#FFFFFF", fontSize: "14px", fontWeight: "600", margin: 0 }}>
                      Compte-rendu de séance
                    </Text>
                  </Column>
                </Row>
              </>
            ) : (
              <Row style={{ backgroundColor: accent }}>
                <Column style={{ padding: logo ? "24px 32px 20px" : "28px 32px" }}>
                  {logo && (
                    <Img src={logo} alt={shopName} width="160" style={{ display: "block", maxHeight: "48px", objectFit: "contain", marginBottom: "14px" }} />
                  )}
                  <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: "10px", fontWeight: "700", letterSpacing: "0.12em", textTransform: "uppercase", margin: "0 0 8px" }}>
                    Compte-rendu · {shopName}
                  </Text>
                  <Text style={{ color: "#FFFFFF", fontSize: "24px", fontWeight: "800", margin: "0 0 4px", letterSpacing: "-0.02em", lineHeight: "1.1" }}>
                    Séance terminée !
                  </Text>
                  <Text style={{ color: "rgba(255,255,255,0.55)", fontSize: "13px", margin: 0 }}>
                    {petLabel} est prêt(e)
                  </Text>
                </Column>
              </Row>
            )}

            {/* ── 2. GREETING ── */}
            <Row>
              <Column style={{ padding: "28px 32px 0" }}>
                {!customMessage && (
                  <Text style={{ fontSize: "18px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 10px" }}>
                    Bonjour {firstName} !
                  </Text>
                )}
                <Text style={{ fontSize: "15px", color: "#3C3C43", lineHeight: "24px", margin: 0 }}>
                  {bodyText}
                </Text>
              </Column>
            </Row>

            {/* ── 3. PHOTOS AVANT / APRÈS ── */}
            {(hasBefore || hasAfter) && (
              <Row>
                <Column style={{ padding: "24px 32px 0" }}>
                  {hasBoth ? (
                    <Section>
                      <Row>
                        <Column style={{ paddingRight: "6px", width: "50%" }}>
                          <Img src={photoBefore!} alt={`${petLabel} avant`} width="268"
                            style={{ display: "block", width: "100%", borderRadius: "12px", objectFit: "cover" }} />
                          <Text style={{ fontSize: "10px", fontWeight: "600", color: "#AEAEB2", textAlign: "center", margin: "6px 0 0" }}>
                            Avant
                          </Text>
                        </Column>
                        <Column style={{ paddingLeft: "6px", width: "50%" }}>
                          <Img src={photoAfter!} alt={`${petLabel} après`} width="268"
                            style={{ display: "block", width: "100%", borderRadius: "12px", objectFit: "cover" }} />
                          <Text style={{ fontSize: "10px", fontWeight: "600", color: "#22C55E", textAlign: "center", margin: "6px 0 0" }}>
                            Après
                          </Text>
                        </Column>
                      </Row>
                    </Section>
                  ) : hasAfter ? (
                    <Img src={photoAfter!} alt={petLabel} width="536"
                      style={{ display: "block", width: "100%", borderRadius: "14px", objectFit: "cover" }} />
                  ) : (
                    <Img src={photoBefore!} alt={petLabel} width="536"
                      style={{ display: "block", width: "100%", borderRadius: "14px", objectFit: "cover" }} />
                  )}
                </Column>
              </Row>
            )}

            {/* ── 4. CTA REBOOKING — juste après les photos ── */}
            {(rebookingPhone || rebookingUrl) && (
              <Row>
                <Column style={{ padding: "24px 32px 0" }}>
                  <Link
                    href={rebookingPhone ? `tel:${rebookingPhone.replace(/\s/g, "")}` : rebookingUrl!}
                    style={{
                      display: "block", textAlign: "center", backgroundColor: accent, color: "#FFFFFF",
                      borderRadius: "12px", padding: "16px 24px", fontSize: "15px", fontWeight: "700",
                      textDecoration: "none",
                    }}
                  >
                    {rebookingPhone ? `📞 Reprendre RDV — ${rebookingPhone}` : "📅 Reprendre un rendez-vous"}
                  </Link>
                </Column>
              </Row>
            )}

            {/* ── 5. PRODUITS — vendus (✓) + recommandés, section unique ── */}
            {allProducts.length > 0 && (
              <Row>
                <Column style={{ padding: "28px 32px 0" }}>
                  <Text style={{ fontSize: "13px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 12px" }}>
                    Produits pour {petLabel}
                  </Text>
                  {allProducts.map((product, i) => (
                    <Section key={i} style={{
                      borderRadius: "10px", marginBottom: "6px",
                      borderLeft: product.sold ? "3px solid #22C55E" : "3px solid #E5E5EA",
                      backgroundColor: product.sold ? "#F0FDF4" : "#FAFAFA",
                    }}>
                      <Row>
                        {absoluteUrl(product.photoUrl) && (
                          <Column style={{ width: "56px", paddingLeft: "12px", verticalAlign: "middle" }}>
                            <Img src={absoluteUrl(product.photoUrl)!} alt={product.name} width="40" height="40"
                              style={{ display: "block", borderRadius: "8px", objectFit: "cover" }} />
                          </Column>
                        )}
                        <Column style={{ padding: "12px 14px", verticalAlign: "middle" }}>
                          <Text style={{ fontSize: "14px", fontWeight: "600", color: "#1C1C1E", margin: 0 }}>
                            {product.sold ? "✓ " : ""}{product.name}
                          </Text>
                          {product.description && (
                            <Text style={{ fontSize: "12px", color: "#8E8E93", margin: "2px 0 0", lineHeight: "17px" }}>
                              {product.description}
                            </Text>
                          )}
                        </Column>
                      </Row>
                    </Section>
                  ))}
                  {recommendedProducts.length > 0 && (
                    <Text style={{ fontSize: "12px", color: "#AEAEB2", margin: "6px 0 0" }}>
                      Disponibles en boutique chez {shopName}.
                    </Text>
                  )}
                </Column>
              </Row>
            )}

            {/* ── 6. FIDÉLITÉ — compact, 1-2 lignes ── */}
            {pointsEarned != null && pointsBalance != null && (
              <Row>
                <Column style={{ padding: "24px 32px 0" }}>
                  <Section style={{ backgroundColor: "#F8F9FA", borderRadius: "12px", border: "1px solid #E5E5EA" }}>
                    <Row>
                      <Column style={{ padding: "16px 20px" }}>
                        <Text style={{ fontSize: "14px", fontWeight: "700", color: "#1C1C1E", margin: "0 0 4px" }}>
                          +{pointsEarned} points gagnés
                        </Text>
                        <Text style={{ fontSize: "13px", color: "#6B7280", margin: 0, lineHeight: "20px" }}>
                          Solde : {balance} pts
                          {unlockedReward && ` · ${unlockedReward.name} débloqué !`}
                          {!unlockedReward && nextReward && ` · Plus que ${nextReward.pointsCost - balance} pts avant ${nextReward.name}`}
                        </Text>
                      </Column>
                    </Row>
                  </Section>
                </Column>
              </Row>
            )}

            {/* ── 7. FOOTER ── */}
            <Row style={{ borderTop: "1px solid #F2F2F7", marginTop: "28px" }}>
              <Column style={{ padding: "16px 32px 22px" }}>
                <Text style={{ fontSize: "11px", color: "#AEAEB2", margin: "0 0 6px", lineHeight: "17px" }}>
                  Vous recevez cet email car vous êtes cliente de {shopName}.
                </Text>
                {unsubscribeUrl && (
                  <Text style={{ fontSize: "10px", color: "#C7C7CC", margin: 0, lineHeight: "15px" }}>
                    <Link href={unsubscribeUrl} style={{ color: "#C7C7CC", textDecoration: "underline" }}>
                      Ne plus recevoir de communications
                    </Link>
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
